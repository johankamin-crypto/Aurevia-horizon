-- =============================================================================
-- Aurevia Horizon — Brique 1 — Schéma initial
-- 10 tables + contraintes + index + RLS + append-only + fonctions serveur
-- Cible : Supabase (PostgreSQL 15+). Testé sur PostgreSQL 16.
--
-- Principes :
--   * RLS activé partout, aucune table lisible par `anon`.
--   * Liste blanche des colonnes modifiables par `authenticated` via GRANT
--     par colonne (le client ne peut même pas nommer `role`, `subscription_*`,
--     `stripe_*`, `effective_level`) + trigger de défense en profondeur.
--   * Écritures sensibles (Stripe, scores de quiz, alertes) réservées au rôle
--     `service_role` côté serveur.
--   * `admin_audit_logs` strictement append-only (privilèges + triggers).
-- =============================================================================

-- ---------------------------------------------------------------------------
-- 0. Utilitaires
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- Rôles « système » autorisés à écrire les champs protégés.
-- (postgres / supabase_admin = migrations et fonctions SECURITY DEFINER,
--  service_role = backend Next.js côté serveur uniquement)
create or replace function public.is_system_role()
returns boolean
language sql
stable
set search_path = ''
as $$
  select current_user in ('postgres', 'supabase_admin', 'service_role');
$$;

-- ---------------------------------------------------------------------------
-- 1. profiles
-- ---------------------------------------------------------------------------
create table public.profiles (
  id                     uuid primary key references auth.users (id) on delete cascade,
  display_name           text check (display_name is null or char_length(display_name) between 1 and 80),
  role                   text not null default 'member'
                           check (role in ('member', 'subscriber', 'admin')),
  self_declared_level    text check (self_declared_level in ('beginner', 'intermediate', 'advanced')),
  effective_level        text check (effective_level in ('beginner', 'intermediate', 'advanced')),
  preferred_currency     text not null default 'EUR'
                           check (preferred_currency in ('EUR', 'USD', 'XOF')),
  timezone               text not null default 'Europe/Paris'
                           check (char_length(timezone) between 1 and 64),
  subscription_tier      text not null default 'free'
                           check (subscription_tier in ('free', 'investor', 'pro')),
  subscription_status    text not null default 'none'
                           check (subscription_status in ('none', 'active', 'trialing', 'past_due',
                                                          'canceled', 'unpaid', 'incomplete',
                                                          'incomplete_expired', 'paused')),
  stripe_customer_id     text unique check (stripe_customer_id is null or stripe_customer_id ~ '^cus_[A-Za-z0-9]+$'),
  stripe_subscription_id text unique check (stripe_subscription_id is null or stripe_subscription_id ~ '^sub_[A-Za-z0-9]+$'),
  created_at             timestamptz not null default now()
);

comment on table public.profiles is
  'Profil applicatif. Champs role/subscription_*/stripe_*/effective_level modifiables uniquement côté serveur.';

create index profiles_role_idx on public.profiles (role) where role <> 'member';

-- Création automatique du profil à l'inscription
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    nullif(left(trim(coalesce(new.raw_user_meta_data ->> 'display_name', '')), 80), '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Garde : champs protégés + validation du fuseau horaire
create or replace function public.profiles_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' and not public.is_system_role() then
    if new.id                     is distinct from old.id
    or new.role                   is distinct from old.role
    or new.effective_level        is distinct from old.effective_level
    or new.subscription_tier      is distinct from old.subscription_tier
    or new.subscription_status    is distinct from old.subscription_status
    or new.stripe_customer_id     is distinct from old.stripe_customer_id
    or new.stripe_subscription_id is distinct from old.stripe_subscription_id
    or new.created_at             is distinct from old.created_at then
      raise exception 'AUREVIA_PROTECTED_FIELD' using errcode = '42501';
    end if;
  end if;

  -- Fuseau IANA valide (lève 22023 sinon)
  perform now() at time zone new.timezone;
  return new;
end;
$$;

create trigger profiles_guard_trg
  before insert or update on public.profiles
  for each row execute function public.profiles_guard();

-- Helper RLS : l'utilisateur courant est-il admin ?
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role = 'admin'
  );
$$;

-- ---------------------------------------------------------------------------
-- 2. billing_events (idempotence webhooks)
-- ---------------------------------------------------------------------------
create table public.billing_events (
  id                uuid primary key default gen_random_uuid(),
  provider          text not null default 'stripe' check (provider in ('stripe')),
  provider_event_id text not null unique check (char_length(provider_event_id) between 1 and 255),
  event_type        text not null check (char_length(event_type) between 1 and 120),
  payload_json      jsonb not null default '{}'::jsonb,   -- payload RÉDUIT (pas d'e-mail ni carte)
  status            text not null default 'processing'
                      check (status in ('processing', 'processed', 'ignored', 'failed')),
  processed_at      timestamptz,
  -- Ajouts techniques (hors liste initiale) nécessaires à la reprise sur erreur :
  received_at       timestamptz not null default now(),
  attempts          integer not null default 1 check (attempts >= 1),
  error_message     text check (error_message is null or char_length(error_message) <= 1000)
);

create index billing_events_status_idx on public.billing_events (status, received_at desc);

-- Réservation atomique d'un événement : 'claimed' | 'duplicate' | 'in_progress'
create or replace function public.claim_billing_event(
  p_provider_event_id text,
  p_event_type        text,
  p_payload           jsonb
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row public.billing_events%rowtype;
begin
  insert into public.billing_events (provider, provider_event_id, event_type, payload_json)
  values ('stripe', p_provider_event_id, p_event_type, coalesce(p_payload, '{}'::jsonb))
  on conflict (provider_event_id) do nothing;

  if found then
    return 'claimed';
  end if;

  select * into v_row
  from public.billing_events
  where provider_event_id = p_provider_event_id
  for update;

  if v_row.status in ('processed', 'ignored') then
    return 'duplicate';
  end if;

  -- Échec précédent, ou traitement bloqué depuis plus de 5 minutes : on reprend.
  if v_row.status = 'failed'
     or (v_row.status = 'processing' and v_row.received_at < now() - interval '5 minutes') then
    update public.billing_events
       set status = 'processing',
           received_at = now(),
           attempts = attempts + 1,
           error_message = null
     where id = v_row.id;
    return 'claimed';
  end if;

  return 'in_progress';
end;
$$;

create or replace function public.finish_billing_event(
  p_provider_event_id text,
  p_status            text,
  p_error             text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_status not in ('processed', 'ignored', 'failed') then
    raise exception 'Statut de fin invalide: %', p_status using errcode = '22023';
  end if;
  update public.billing_events
     set status = p_status,
         processed_at = case when p_status in ('processed', 'ignored') then now() else processed_at end,
         error_message = left(p_error, 1000)
   where provider_event_id = p_provider_event_id;
end;
$$;

-- Application d'un état d'abonnement (toujours relu depuis l'API Stripe).
-- Retour : 'applied' | 'profile_not_found' | 'ignored_stale_subscription'
create or replace function public.apply_stripe_subscription(
  p_customer_id     text,
  p_subscription_id text,
  p_status          text,
  p_tier            text,
  p_user_hint       uuid default null
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_profile  public.profiles%rowtype;
  v_entitled boolean;
begin
  if p_tier not in ('free', 'investor', 'pro') then
    raise exception 'Plan invalide: %', p_tier using errcode = '22023';
  end if;

  select * into v_profile from public.profiles
  where stripe_customer_id = p_customer_id
  for update;

  if not found and p_user_hint is not null then
    select * into v_profile from public.profiles
    where id = p_user_hint
      and (stripe_customer_id is null or stripe_customer_id = p_customer_id)
    for update;
  end if;

  if not found then
    return 'profile_not_found';
  end if;

  -- Un ancien abonnement terminé ne doit jamais écraser un abonnement plus récent.
  if v_profile.stripe_subscription_id is not null
     and v_profile.stripe_subscription_id <> p_subscription_id
     and p_status not in ('active', 'trialing', 'past_due') then
    return 'ignored_stale_subscription';
  end if;

  -- past_due = période de grâce pendant les relances Stripe (configurable)
  v_entitled := p_status in ('active', 'trialing', 'past_due');

  update public.profiles
     set stripe_customer_id     = p_customer_id,
         stripe_subscription_id = p_subscription_id,
         subscription_status    = p_status,
         subscription_tier      = case when v_entitled then p_tier else 'free' end,
         role = case
                  when role = 'admin' then 'admin'
                  when v_entitled and p_tier <> 'free' then 'subscriber'
                  else 'member'
                end
   where id = v_profile.id;

  return 'applied';
end;
$$;

-- Entitlement côté base (réutilisable dans les policies des briques suivantes)
create or replace function public.current_plan()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select case
           when p.subscription_status in ('active', 'trialing', 'past_due') then p.subscription_tier
           else 'free'
         end
  from public.profiles p
  where p.id = (select auth.uid());
$$;

-- ---------------------------------------------------------------------------
-- 3. assets
-- ---------------------------------------------------------------------------
create table public.assets (
  id               uuid primary key default gen_random_uuid(),
  isin             text unique check (isin is null or isin ~ '^[A-Z]{2}[A-Z0-9]{9}[0-9]$'),
  ticker           text check (ticker is null or char_length(ticker) between 1 and 20),
  name             text not null check (char_length(name) between 1 and 200),
  asset_class      text not null check (asset_class in ('etf_pea', 'equity', 'brvm')),
  market           text not null check (market in ('EU', 'US', 'BRVM')),
  pea_eligible     boolean not null default false,
  currency         text not null check (currency in ('EUR', 'USD', 'XOF')),
  lifecycle_status text not null default 'active'
                     check (lifecycle_status in ('new', 'active', 'suspended', 'delisted')),
  liquidity_tier   text check (liquidity_tier in ('high', 'medium', 'low', 'very_low')),
  source_url       text check (source_url is null or source_url ~ '^https://'),
  data_as_of       date,
  published_status text not null default 'draft'
                     check (published_status in ('draft', 'review', 'published', 'archived')),
  is_demo          boolean not null default false,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  constraint assets_brvm_currency_chk check (market <> 'BRVM' or currency = 'XOF'),
  constraint assets_etf_pea_chk       check (asset_class <> 'etf_pea' or market = 'EU')
);

create unique index assets_ticker_market_uidx on public.assets (market, ticker) where ticker is not null;
create index assets_published_idx  on public.assets (published_status, asset_class, name);
create index assets_market_idx     on public.assets (market);

create trigger assets_updated_at
  before update on public.assets
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 4. asset_details
-- ---------------------------------------------------------------------------
create table public.asset_details (
  asset_id                   uuid primary key references public.assets (id) on delete cascade,
  ter_pct                    numeric(6, 4) check (ter_pct is null or ter_pct between 0 and 10),
  replication_type           text check (replication_type in ('physical', 'synthetic')),
  distribution_policy        text check (distribution_policy in ('accumulating', 'distributing')),
  dividend_yield_gross_pct   numeric(7, 4) check (dividend_yield_gross_pct is null or dividend_yield_gross_pct between 0 and 100),
  dividend_yield_net_est_pct numeric(7, 4) check (dividend_yield_net_est_pct is null or dividend_yield_net_est_pct between 0 and 100),
  withholding_tax_note       text check (withholding_tax_note is null or char_length(withholding_tax_note) <= 1000),
  thesis_summary             text check (thesis_summary is null or char_length(thesis_summary) <= 4000),
  key_metrics_json           jsonb not null default '{}'::jsonb check (jsonb_typeof(key_metrics_json) = 'object'),
  risks_json                 jsonb not null default '[]'::jsonb check (jsonb_typeof(risks_json) = 'array'),
  invalidation_rule          text check (invalidation_rule is null or char_length(invalidation_rule) <= 1000),
  invalidation_status        text not null default 'pending'
                               check (invalidation_status in ('verified', 'estimated', 'pending')),
  overlap_benchmarks_json    jsonb not null default '[]'::jsonb check (jsonb_typeof(overlap_benchmarks_json) = 'array'),
  constraint asset_details_net_le_gross_chk check (
    dividend_yield_net_est_pct is null
    or dividend_yield_gross_pct is null
    or dividend_yield_net_est_pct <= dividend_yield_gross_pct
  )
);

-- ---------------------------------------------------------------------------
-- 5. investment_journal_entries
-- ---------------------------------------------------------------------------
create table public.investment_journal_entries (
  id                       uuid primary key default gen_random_uuid(),
  user_id                  uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  asset_id                 uuid not null references public.assets (id) on delete restrict,
  account_wrapper          text not null check (account_wrapper in ('pea', 'cto', 'brvm_sgi', 'other')),
  horizon                  text not null check (horizon in ('long', 'medium', 'short')),
  monthly_amount           numeric(16, 2) not null check (monthly_amount > 0 and monthly_amount < 1000000000000),
  monthly_currency         text not null check (monthly_currency in ('EUR', 'USD', 'XOF')),
  investment_day_of_month  smallint not null check (investment_day_of_month between 1 and 28),
  personal_thesis          text check (personal_thesis is null or char_length(personal_thesis) <= 2000),
  personal_review_trigger  text check (personal_review_trigger is null or char_length(personal_review_trigger) <= 1000),
  alert_mode               text not null default 'monthly_digest'
                             check (alert_mode in ('events_only', 'monthly_digest', 'daily_brief')),
  is_active                boolean not null default true,
  created_at               timestamptz not null default now(),
  updated_at               timestamptz not null default now(),
  -- Le PEA est un compte en euros
  constraint journal_pea_eur_chk check (account_wrapper <> 'pea' or monthly_currency = 'EUR'),
  -- Cible de la FK composite des révisions (empêche toute révision croisée entre utilisateurs)
  constraint journal_id_user_uniq unique (id, user_id)
);

create index journal_user_list_idx on public.investment_journal_entries (user_id, created_at desc, id desc);
create index journal_asset_idx     on public.investment_journal_entries (asset_id);
create index journal_digest_idx    on public.investment_journal_entries (investment_day_of_month, alert_mode)
  where is_active;
create index journal_horizon_idx   on public.investment_journal_entries (user_id, horizon) where is_active;

create trigger journal_updated_at
  before update on public.investment_journal_entries
  for each row execute function public.set_updated_at();

-- SECURITY INVOKER volontaire : la lecture de `assets` passe par la RLS de
-- l'appelant (un membre ne « voit » pas un brouillon) et is_system_role()
-- reflète le vrai rôle appelant (dans un SECURITY DEFINER, current_user = owner).
create or replace function public.journal_entries_validate()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_pea_eligible boolean;
  v_published    text;
  v_count        integer;
begin
  if tg_op = 'INSERT' or new.asset_id is distinct from old.asset_id
     or new.account_wrapper is distinct from old.account_wrapper then
    select a.pea_eligible, a.published_status
      into v_pea_eligible, v_published
      from public.assets a
     where a.id = new.asset_id;

    if not found then
      -- inexistant OU non visible pour l'appelant (brouillon) : même réponse, aucune fuite
      raise exception 'AUREVIA_ASSET_UNAVAILABLE' using errcode = '23503';
    end if;
    if new.asset_id is distinct from (case when tg_op = 'UPDATE' then old.asset_id end)
       and v_published <> 'published' and not public.is_system_role() then
      raise exception 'AUREVIA_ASSET_UNAVAILABLE' using errcode = '23514';
    end if;
    if new.account_wrapper = 'pea' and not v_pea_eligible then
      raise exception 'AUREVIA_PEA_INELIGIBLE' using errcode = '23514';
    end if;
  end if;

  if tg_op = 'INSERT' then
    select count(*) into v_count
      from public.investment_journal_entries
     where user_id = new.user_id;
    if v_count >= 200 then
      raise exception 'AUREVIA_JOURNAL_LIMIT' using errcode = '23514';
    end if;
  end if;

  return new;
end;
$$;

create trigger journal_validate_trg
  before insert or update on public.investment_journal_entries
  for each row execute function public.journal_entries_validate();

-- Totaux mensuels / annuels TOUJOURS séparés par devise (RLS appliquée : security invoker)
create or replace function public.my_journal_totals()
returns table (currency text, monthly_total numeric, annual_total numeric, active_lines bigint)
language sql
stable
security invoker
set search_path = ''
as $$
  select e.monthly_currency,
         sum(e.monthly_amount),
         sum(e.monthly_amount) * 12,
         count(*)
    from public.investment_journal_entries e
   where e.user_id = (select auth.uid())
     and e.is_active
   group by e.monthly_currency
   order by e.monthly_currency;
$$;

-- ---------------------------------------------------------------------------
-- 6. journal_reviews
-- ---------------------------------------------------------------------------
create table public.journal_reviews (
  id                    uuid primary key default gen_random_uuid(),
  user_id               uuid not null default auth.uid(),
  journal_entry_id      uuid not null,
  period_month          date not null check (period_month = date_trunc('month', period_month)::date),
  note                  text not null check (char_length(note) between 1 and 4000),
  decision_summary      text check (decision_summary is null or char_length(decision_summary) <= 500),
  allocated_amount_note numeric(16, 2) check (allocated_amount_note is null or allocated_amount_note >= 0),
  allocated_currency    text check (allocated_currency in ('EUR', 'USD', 'XOF')),
  created_at            timestamptz not null default now(),
  constraint reviews_amount_currency_chk check ((allocated_amount_note is null) = (allocated_currency is null)),
  constraint reviews_one_per_month_uniq unique (journal_entry_id, period_month),
  constraint reviews_entry_owner_fk foreign key (journal_entry_id, user_id)
    references public.investment_journal_entries (id, user_id) on delete cascade
);

create index reviews_entry_period_idx on public.journal_reviews (journal_entry_id, period_month desc);
create index reviews_user_idx         on public.journal_reviews (user_id, period_month desc);

-- ---------------------------------------------------------------------------
-- 7. learning_progress
-- ---------------------------------------------------------------------------
create table public.learning_progress (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null references public.profiles (id) on delete cascade,
  course_code       text not null check (course_code in ('0.1', '0.2', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2')),
  completed         boolean not null default false,
  best_score        smallint check (best_score is null or best_score between 0 and 3),
  last_attempted_at timestamptz,
  constraint learning_progress_user_course_uniq unique (user_id, course_code)
);

-- ---------------------------------------------------------------------------
-- 8. alerts_log
-- ---------------------------------------------------------------------------
create table public.alerts_log (
  id           uuid primary key default gen_random_uuid(),
  dedup_key    text not null check (char_length(dedup_key) between 1 and 200),
  user_id      uuid not null references public.profiles (id) on delete cascade,
  asset_id     uuid references public.assets (id) on delete set null,
  event_type   text not null check (char_length(event_type) between 1 and 80),
  channel      text not null check (channel in ('email', 'in_app')),
  payload_json jsonb not null default '{}'::jsonb,
  status       text not null default 'queued'
                 check (status in ('queued', 'sent', 'failed', 'skipped_duplicate')),
  sent_at      timestamptz,
  created_at   timestamptz not null default now(),
  constraint alerts_log_dedup_uniq unique (dedup_key, user_id, channel)
);

create index alerts_user_idx   on public.alerts_log (user_id, created_at desc);
create index alerts_status_idx on public.alerts_log (status, created_at desc);
create index alerts_asset_idx  on public.alerts_log (asset_id) where asset_id is not null;

-- ---------------------------------------------------------------------------
-- 9. anomaly_reports
-- ---------------------------------------------------------------------------
create table public.anomaly_reports (
  id          uuid primary key default gen_random_uuid(),
  reporter_id uuid default auth.uid() references public.profiles (id) on delete set null,
  target_type text not null check (target_type in ('asset', 'course')),
  target_id   text not null,
  reason      text not null check (reason in ('data_error', 'broken_source', 'eligibility_tax', 'display_issue', 'other')),
  description text check (description is null or char_length(description) <= 2000),
  status      text not null default 'open' check (status in ('open', 'in_review', 'resolved', 'rejected')),
  created_at  timestamptz not null default now(),
  resolved_at timestamptz,
  constraint reports_target_format_chk check (
    (target_type = 'asset'  and target_id ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$')
    or (target_type = 'course' and target_id in ('0.1', '0.2', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'))
  ),
  constraint reports_resolution_chk check ((status in ('resolved', 'rejected')) = (resolved_at is not null)),
  constraint reports_other_needs_description_chk check (reason <> 'other' or char_length(coalesce(description, '')) >= 10)
);

-- Anti-doublon : un seul signalement ouvert par (reporter, cible)
create unique index reports_open_dedup_uidx
  on public.anomaly_reports (reporter_id, target_type, target_id)
  where status in ('open', 'in_review');

create index reports_status_idx   on public.anomaly_reports (status, created_at desc);
create index reports_reporter_idx on public.anomaly_reports (reporter_id, created_at desc);
create index reports_target_idx   on public.anomaly_reports (target_type, target_id);

-- Rate limiting en base (filet de sécurité, en plus du rate limit Redis applicatif)
-- SECURITY INVOKER : même raison que journal_entries_validate (RLS de l'appelant).
create or replace function public.anomaly_reports_guard()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_recent integer;
begin
  if public.is_system_role() then
    return new;
  end if;

  if new.target_type = 'asset' and not exists (
       select 1 from public.assets a
        where a.id = new.target_id::uuid and a.published_status = 'published') then
    raise exception 'AUREVIA_REPORT_TARGET_NOT_FOUND' using errcode = '23503';
  end if;

  select count(*) into v_recent
    from public.anomaly_reports
   where reporter_id = new.reporter_id
     and created_at > now() - interval '1 hour';

  if v_recent >= 10 then
    raise exception 'AUREVIA_REPORT_RATE_LIMIT' using errcode = 'P0001';
  end if;

  return new;
end;
$$;

create trigger anomaly_reports_guard_trg
  before insert on public.anomaly_reports
  for each row execute function public.anomaly_reports_guard();

-- ---------------------------------------------------------------------------
-- 10. admin_audit_logs — STRICTEMENT APPEND-ONLY
-- ---------------------------------------------------------------------------
create table public.admin_audit_logs (
  id           bigint generated always as identity primary key,
  admin_id     uuid not null,          -- volontairement sans FK : aucune cascade ne peut toucher le journal
  action       text not null check (action ~ '^[a-z_]+\.[a-z_]+$' and char_length(action) <= 80),
  target_type  text not null check (char_length(target_type) between 1 and 60),
  target_id    text check (target_id is null or char_length(target_id) <= 120),
  payload_json jsonb not null default '{}'::jsonb,
  created_at   timestamptz not null default now()
);

create index audit_created_idx on public.admin_audit_logs (created_at desc, id desc);
create index audit_admin_idx   on public.admin_audit_logs (admin_id, created_at desc);
create index audit_target_idx  on public.admin_audit_logs (target_type, target_id);

create or replace function public.admin_audit_logs_block_mutation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'AUREVIA_AUDIT_APPEND_ONLY: % interdit sur admin_audit_logs', tg_op
    using errcode = '42501';
end;
$$;

create trigger admin_audit_logs_no_update_delete
  before update or delete on public.admin_audit_logs
  for each row execute function public.admin_audit_logs_block_mutation();

create trigger admin_audit_logs_no_truncate
  before truncate on public.admin_audit_logs
  for each statement execute function public.admin_audit_logs_block_mutation();

-- Écriture d'une entrée d'audit (admin authentifié uniquement)
create or replace function public.log_admin_action(
  p_action      text,
  p_target_type text,
  p_target_id   text,
  p_payload     jsonb default '{}'::jsonb
)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id bigint;
begin
  if not public.is_admin() then
    raise exception 'AUREVIA_FORBIDDEN' using errcode = '42501';
  end if;
  insert into public.admin_audit_logs (admin_id, action, target_type, target_id, payload_json)
  values ((select auth.uid()), p_action, p_target_type, p_target_id, coalesce(p_payload, '{}'::jsonb))
  returning id into v_id;
  return v_id;
end;
$$;

-- Changement de statut d'un signalement + audit dans la MÊME transaction
create or replace function public.admin_update_report_status(
  p_report_id uuid,
  p_status    text,
  p_note      text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old text;
begin
  if not public.is_admin() then
    raise exception 'AUREVIA_FORBIDDEN' using errcode = '42501';
  end if;
  if p_status not in ('open', 'in_review', 'resolved', 'rejected') then
    raise exception 'Statut invalide' using errcode = '22023';
  end if;

  select status into v_old from public.anomaly_reports where id = p_report_id for update;
  if not found then
    raise exception 'AUREVIA_NOT_FOUND' using errcode = 'P0002';
  end if;
  if v_old = p_status then
    return;
  end if;

  update public.anomaly_reports
     set status = p_status,
         resolved_at = case when p_status in ('resolved', 'rejected') then now() else null end
   where id = p_report_id;

  insert into public.admin_audit_logs (admin_id, action, target_type, target_id, payload_json)
  values ((select auth.uid()), 'report.status_change', 'anomaly_report', p_report_id::text,
          jsonb_build_object('from', v_old, 'to', p_status, 'note', left(p_note, 500)));
end;
$$;

-- Changement de rôle (admin) + audit, sans auto-rétrogradation
create or replace function public.admin_set_user_role(p_user_id uuid, p_role text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old text;
begin
  if not public.is_admin() then
    raise exception 'AUREVIA_FORBIDDEN' using errcode = '42501';
  end if;
  if p_role not in ('member', 'subscriber', 'admin') then
    raise exception 'Rôle invalide' using errcode = '22023';
  end if;
  if p_user_id = (select auth.uid()) then
    raise exception 'AUREVIA_SELF_ROLE_CHANGE' using errcode = '42501';
  end if;

  select role into v_old from public.profiles where id = p_user_id for update;
  if not found then
    raise exception 'AUREVIA_NOT_FOUND' using errcode = 'P0002';
  end if;

  update public.profiles set role = p_role where id = p_user_id;

  insert into public.admin_audit_logs (admin_id, action, target_type, target_id, payload_json)
  values ((select auth.uid()), 'user.role_change', 'profile', p_user_id::text,
          jsonb_build_object('from', v_old, 'to', p_role));
end;
$$;

-- =============================================================================
-- RLS + PRIVILÈGES
-- On repart de zéro : aucun accès implicite, puis liste blanche explicite.
-- =============================================================================
alter table public.profiles                   enable row level security;
alter table public.billing_events             enable row level security;
alter table public.assets                     enable row level security;
alter table public.asset_details              enable row level security;
alter table public.investment_journal_entries enable row level security;
alter table public.journal_reviews            enable row level security;
alter table public.learning_progress          enable row level security;
alter table public.alerts_log                 enable row level security;
alter table public.anomaly_reports            enable row level security;
alter table public.admin_audit_logs           enable row level security;

revoke all on
  public.profiles, public.billing_events, public.assets, public.asset_details,
  public.investment_journal_entries, public.journal_reviews, public.learning_progress,
  public.alerts_log, public.anomaly_reports, public.admin_audit_logs
from anon, authenticated;

-- service_role : accès serveur complet (BYPASSRLS) SAUF mutation de l'audit
grant select, insert, update, delete on
  public.profiles, public.billing_events, public.assets, public.asset_details,
  public.investment_journal_entries, public.journal_reviews, public.learning_progress,
  public.alerts_log, public.anomaly_reports
to service_role;
revoke all on public.admin_audit_logs from service_role;
grant select, insert on public.admin_audit_logs to service_role;
grant usage on sequence public.admin_audit_logs_id_seq to service_role;

-- --- profiles -------------------------------------------------------------
grant select on public.profiles to authenticated;
grant update (display_name, self_declared_level, preferred_currency, timezone)
  on public.profiles to authenticated;

create policy profiles_select_own_or_admin on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()));

create policy profiles_update_own on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- --- billing_events (lecture admin uniquement, écriture service_role) -------
grant select on public.billing_events to authenticated;

create policy billing_events_admin_read on public.billing_events
  for select to authenticated
  using ((select public.is_admin()));

-- --- assets / asset_details -----------------------------------------------
grant select on public.assets, public.asset_details to authenticated;
grant insert, update, delete on public.assets, public.asset_details to authenticated; -- filtré par RLS admin

create policy assets_read_published on public.assets
  for select to authenticated
  using (published_status = 'published' or (select public.is_admin()));

create policy assets_admin_insert on public.assets
  for insert to authenticated with check ((select public.is_admin()));
create policy assets_admin_update on public.assets
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy assets_admin_delete on public.assets
  for delete to authenticated using ((select public.is_admin()));

create policy asset_details_read on public.asset_details
  for select to authenticated
  using (
    (select public.is_admin())
    or exists (select 1 from public.assets a
               where a.id = asset_details.asset_id and a.published_status = 'published')
  );
create policy asset_details_admin_insert on public.asset_details
  for insert to authenticated with check ((select public.is_admin()));
create policy asset_details_admin_update on public.asset_details
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy asset_details_admin_delete on public.asset_details
  for delete to authenticated using ((select public.is_admin()));

-- --- investment_journal_entries (strictement personnel, pas d'accès admin) --
grant select, delete on public.investment_journal_entries to authenticated;
grant insert (asset_id, account_wrapper, horizon, monthly_amount, monthly_currency,
              investment_day_of_month, personal_thesis, personal_review_trigger, alert_mode, is_active)
  on public.investment_journal_entries to authenticated;
grant update (asset_id, account_wrapper, horizon, monthly_amount, monthly_currency,
              investment_day_of_month, personal_thesis, personal_review_trigger, alert_mode, is_active)
  on public.investment_journal_entries to authenticated;

create policy journal_select_own on public.investment_journal_entries
  for select to authenticated using (user_id = (select auth.uid()));
create policy journal_insert_own on public.investment_journal_entries
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy journal_update_own on public.investment_journal_entries
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
create policy journal_delete_own on public.investment_journal_entries
  for delete to authenticated using (user_id = (select auth.uid()));

-- --- journal_reviews ------------------------------------------------------
grant select, delete on public.journal_reviews to authenticated;
grant insert (journal_entry_id, period_month, note, decision_summary, allocated_amount_note, allocated_currency)
  on public.journal_reviews to authenticated;
grant update (note, decision_summary, allocated_amount_note, allocated_currency)
  on public.journal_reviews to authenticated;

create policy reviews_select_own on public.journal_reviews
  for select to authenticated using (user_id = (select auth.uid()));
create policy reviews_insert_own on public.journal_reviews
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy reviews_update_own on public.journal_reviews
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
create policy reviews_delete_own on public.journal_reviews
  for delete to authenticated using (user_id = (select auth.uid()));

-- --- learning_progress (lecture seule côté client : scores calculés serveur) --
grant select on public.learning_progress to authenticated;
create policy learning_select_own on public.learning_progress
  for select to authenticated using (user_id = (select auth.uid()));

-- --- alerts_log (lecture : propriétaire ou admin ; écriture : service_role) ---
grant select on public.alerts_log to authenticated;
create policy alerts_select_own_or_admin on public.alerts_log
  for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));

-- --- anomaly_reports ------------------------------------------------------
grant select on public.anomaly_reports to authenticated;
grant insert (target_type, target_id, reason, description) on public.anomaly_reports to authenticated;

create policy reports_select_own_or_admin on public.anomaly_reports
  for select to authenticated
  using (reporter_id = (select auth.uid()) or (select public.is_admin()));
create policy reports_insert_own on public.anomaly_reports
  for insert to authenticated
  with check (reporter_id = (select auth.uid()) and status = 'open');
-- Pas de policy UPDATE/DELETE : les admins passent par admin_update_report_status()

-- --- admin_audit_logs -----------------------------------------------------
grant select on public.admin_audit_logs to authenticated;
create policy audit_admin_read on public.admin_audit_logs
  for select to authenticated using ((select public.is_admin()));
-- Aucune policy INSERT/UPDATE/DELETE : écriture via fonctions SECURITY DEFINER uniquement.

-- --- Fonctions : exécution explicite -------------------------------------
revoke execute on function
  public.is_admin(), public.current_plan(), public.my_journal_totals(),
  public.claim_billing_event(text, text, jsonb), public.finish_billing_event(text, text, text),
  public.apply_stripe_subscription(text, text, text, text, uuid),
  public.log_admin_action(text, text, text, jsonb),
  public.admin_update_report_status(uuid, text, text),
  public.admin_set_user_role(uuid, text),
  public.handle_new_user(), public.profiles_guard(), public.journal_entries_validate(),
  public.anomaly_reports_guard(), public.admin_audit_logs_block_mutation(),
  public.set_updated_at(), public.is_system_role()
from public, anon, authenticated;  -- Supabase accorde EXECUTE par défaut : on retire tout puis on ré-accorde

grant execute on function
  public.is_admin(), public.current_plan(), public.my_journal_totals(),
  public.log_admin_action(text, text, text, jsonb),
  public.admin_update_report_status(uuid, text, text),
  public.admin_set_user_role(uuid, text),
  public.is_system_role()
to authenticated;

grant execute on function
  public.claim_billing_event(text, text, jsonb), public.finish_billing_event(text, text, text),
  public.apply_stripe_subscription(text, text, text, text, uuid),
  public.is_admin(), public.current_plan(), public.is_system_role()
to service_role;

-- Les fonctions de trigger doivent rester exécutables par les rôles qui écrivent
grant execute on function
  public.profiles_guard(), public.journal_entries_validate(), public.anomaly_reports_guard(),
  public.admin_audit_logs_block_mutation(), public.set_updated_at()
to authenticated, service_role;
