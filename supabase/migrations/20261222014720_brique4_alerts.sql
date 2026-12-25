-- =============================================================================
-- Aurevia Horizon — Brique 4 — Moteur d'alertes par lots, rituel mensuel, e-mails
-- Aucune nouvelle table : alerts_log devient la file d'attente (statuts, tentatives,
-- verrous), profiles porte les préférences et exclusions e-mail.
--
-- Cycle d'une alerte e-mail :
--   pending --claim--> processing --(envoyé)--> sent
--                         |--(échec, < 5 essais)--> pending (backoff)
--                         |--(échec, 5e essai)----> failed
--                         |--(exclusion/opt-out)--> suppressed
--                         |--(plus rien à dire)---> cancelled
--                         |--(déjà envoyé)--------> skipped_duplicate
--   processing bloqué > 10 min => repris (pending) ou failed si plafond atteint.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- 1. alerts_log : file d'attente
-- ---------------------------------------------------------------------------
alter table public.alerts_log drop constraint alerts_log_status_check;
update public.alerts_log set status = 'pending' where status = 'queued';
alter table public.alerts_log
  alter column status set default 'pending',
  add constraint alerts_log_status_check
    check (status in ('pending', 'processing', 'sent', 'failed', 'skipped_duplicate', 'suppressed', 'cancelled')),
  add column attempts            integer not null default 0 constraint alerts_attempts_chk check (attempts between 0 and 5),
  add column next_attempt_at     timestamptz not null default now(),
  add column locked_at           timestamptz,
  add column batch_id            uuid,
  add column last_error          text constraint alerts_last_error_chk check (last_error is null or char_length(last_error) <= 500),
  add column provider_message_id text,
  add column duplicate_hits      integer not null default 0 constraint alerts_dup_hits_chk check (duplicate_hits >= 0),
  add column last_duplicate_at   timestamptz,
  add constraint alerts_sent_at_chk check (status <> 'sent' or sent_at is not null);

create index alerts_queue_idx   on public.alerts_log (next_attempt_at, id) where status = 'pending' and channel = 'email';
create index alerts_processing_idx on public.alerts_log (locked_at) where status = 'processing';
create index alerts_user_event_idx on public.alerts_log (user_id, event_type, created_at desc);
create index alerts_batch_idx   on public.alerts_log (batch_id) where batch_id is not null;
create index alerts_created_idx on public.alerts_log (created_at desc, channel, status);

-- ---------------------------------------------------------------------------
-- 2. profiles : préférences et exclusions e-mail
-- ---------------------------------------------------------------------------
alter table public.profiles
  add column email_alerts_opt_out    boolean not null default false,
  add column email_opt_out_at        timestamptz,
  add column email_suppressed_at     timestamptz,
  add column email_suppression_reason text constraint profiles_suppression_reason_chk
    check (email_suppression_reason in ('hard_bounce', 'complaint')),
  add constraint profiles_suppression_pair_chk check ((email_suppressed_at is null) = (email_suppression_reason is null));

-- Le membre peut couper / réactiver ses e-mails d'alerte lui-même
grant update (email_alerts_opt_out) on public.profiles to authenticated;

create index profiles_email_state_idx on public.profiles (email_suppression_reason) where email_suppressed_at is not null;

create or replace function public.profiles_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' and not public.is_system_role() then
    if new.id                       is distinct from old.id
    or new.role                     is distinct from old.role
    or new.effective_level          is distinct from old.effective_level
    or new.subscription_tier        is distinct from old.subscription_tier
    or new.subscription_status      is distinct from old.subscription_status
    or new.stripe_customer_id       is distinct from old.stripe_customer_id
    or new.stripe_subscription_id   is distinct from old.stripe_subscription_id
    or new.express_quiz_score       is distinct from old.express_quiz_score
    or new.express_quiz_at          is distinct from old.express_quiz_at
    or new.email_suppressed_at      is distinct from old.email_suppressed_at
    or new.email_suppression_reason is distinct from old.email_suppression_reason
    or new.created_at               is distinct from old.created_at then
      raise exception 'AUREVIA_PROTECTED_FIELD' using errcode = '42501';
    end if;
  end if;

  if tg_op = 'UPDATE' and new.onboarding_path is distinct from old.onboarding_path then
    new.onboarding_chosen_at := case when new.onboarding_path is null then null else now() end;
  elsif tg_op = 'INSERT' and new.onboarding_path is not null then
    new.onboarding_chosen_at := now();
  end if;

  if tg_op = 'UPDATE' and new.email_alerts_opt_out is distinct from old.email_alerts_opt_out then
    new.email_opt_out_at := case when new.email_alerts_opt_out then now() else null end;
  end if;

  perform now() at time zone new.timezone;
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- 3. Mise en file générique (idempotente)
--    Même (dedup_key, user_id, channel) rejoué => aucune nouvelle alerte,
--    compteur duplicate_hits incrémenté et résultat « skipped_duplicate ».
-- ---------------------------------------------------------------------------
create or replace function public.enqueue_alert(
  p_user_id    uuid,
  p_dedup_key  text,
  p_event_type text,
  p_channel    text,
  p_payload    jsonb,
  p_asset_id   uuid default null
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_inserted boolean;
begin
  insert into public.alerts_log as a (dedup_key, user_id, asset_id, event_type, channel, payload_json, status, sent_at)
  values (p_dedup_key, p_user_id, p_asset_id, p_event_type, p_channel, coalesce(p_payload, '{}'::jsonb),
          case when p_channel = 'in_app' then 'sent' else 'pending' end,
          case when p_channel = 'in_app' then now() end)
  on conflict (dedup_key, user_id, channel) do update
    set duplicate_hits = a.duplicate_hits + 1,
        last_duplicate_at = now()
  returning (xmax = 0) into v_inserted;

  return case when v_inserted then 'created' else 'skipped_duplicate' end;
end;
$$;

-- ---------------------------------------------------------------------------
-- 4. Rituel mensuel consolidé (fenêtre 24–48 h avant le jour d'investissement,
--    évaluée dans le fuseau ACTUEL du profil)
--
--  * Candidats : chaque ligne active en mode monthly_digest, pour le mois local
--    courant et le suivant (jour 1–28 : la date existe toujours).
--  * Couverture : une ligne est « couverte » pour une date d'investissement
--    locale (entry@AAAA-MM-JJ) dès qu'un récapitulatif l'inclut. La clé ne dépend
--    PAS du fuseau : changer de fuseau ne recrée jamais le récapitulatif.
--  * Consolidation : quand la fenêtre de la première date non couverte s'ouvre,
--    UN récapitulatif inclut toutes les lignes non couvertes dont la date tombe
--    dans les 7 jours suivants (au plus ~4 messages par mois et par membre).
-- ---------------------------------------------------------------------------
create or replace function public.digest_candidates(p_now timestamptz, p_user_id uuid default null)
returns table (user_id uuid, entry_id uuid, tz text, inv_date date, inv_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select e.user_id, e.id, p.timezone, d.inv_date, (d.inv_date::timestamp at time zone p.timezone)
    from public.investment_journal_entries e
    join public.profiles p on p.id = e.user_id
   cross join lateral (
     select ((date_trunc('month', p_now at time zone p.timezone) + make_interval(months => k))::date
             + (e.investment_day_of_month - 1)) as inv_date
       from generate_series(0, 1) as k
   ) d
   where e.is_active
     and e.alert_mode = 'monthly_digest'
     and not p.email_alerts_opt_out
     and p.email_suppressed_at is null
     and (p_user_id is null or e.user_id = p_user_id);
$$;

create or replace function public.is_digest_covered(p_user_id uuid, p_entry_id uuid, p_inv_date date)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.alerts_log a
     where a.user_id = p_user_id
       and a.event_type = 'monthly_digest'
       and a.status <> 'cancelled'
       and a.payload_json -> 'covered' ? (p_entry_id::text || '@' || p_inv_date::text));
$$;

create or replace function public.enqueue_monthly_digests(p_now timestamptz default now(), p_max_users integer default 2000)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  r          record;
  v_days     integer[];
  v_entries  jsonb;
  v_covered  jsonb;
  v_result   text;
  v_users    integer := 0;
  v_created  integer := 0;
  v_dup      integer := 0;
begin
  -- Une seule planification à la fois (deux crons qui se chevauchent ne doublonnent rien)
  if not pg_try_advisory_xact_lock(hashtext('aurevia.enqueue_monthly_digests')) then
    return jsonb_build_object('skipped', 'locked');
  end if;

  -- Pré-filtre indexé : seuls les jours d'investissement J+0..J+3 (UTC, ±1 j de fuseau) peuvent être dus
  v_days := array(select distinct extract(day from p_now + make_interval(days => k))::integer
                    from generate_series(-1, 3) as k);

  for r in
    select c.user_id, min(c.inv_date) as anchor, min(c.tz) as tz
      from public.digest_candidates(p_now) c
      join public.investment_journal_entries e on e.id = c.entry_id
     where e.investment_day_of_month = any (v_days)
       and p_now >= c.inv_at - interval '48 hours'
       and p_now <  c.inv_at - interval '24 hours'
       and not public.is_digest_covered(c.user_id, c.entry_id, c.inv_date)
     group by c.user_id
     order by c.user_id
     limit p_max_users
  loop
    v_users := v_users + 1;

    select jsonb_agg(c.entry_id order by c.inv_date, c.entry_id),
           jsonb_agg(c.entry_id::text || '@' || c.inv_date::text order by c.inv_date, c.entry_id)
      into v_entries, v_covered
      from public.digest_candidates(p_now, r.user_id) c
     where c.inv_date between r.anchor and r.anchor + 6
       and not public.is_digest_covered(c.user_id, c.entry_id, c.inv_date);

    continue when v_entries is null;

    -- Charge utile minimale : identifiants et dates, AUCUN montant (rendu à l'envoi depuis le journal)
    v_result := public.enqueue_alert(
      r.user_id,
      'monthly_digest:' || r.anchor::text,
      'monthly_digest',
      'email',
      jsonb_build_object('anchor_date', r.anchor, 'timezone', r.tz, 'entry_ids', v_entries, 'covered', v_covered));

    if v_result = 'created' then v_created := v_created + 1; else v_dup := v_dup + 1; end if;
  end loop;

  return jsonb_build_object('users_due', v_users, 'created', v_created, 'skipped_duplicate', v_dup);
end;
$$;

-- ---------------------------------------------------------------------------
-- 5. Brief quotidien (optionnel) : un seul par jour LOCAL, entre 7 h et 12 h locales
-- ---------------------------------------------------------------------------
create or replace function public.enqueue_daily_briefs(p_now timestamptz default now(), p_max_users integer default 5000)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  r         record;
  v_result  text;
  v_created integer := 0;
  v_dup     integer := 0;
begin
  if not pg_try_advisory_xact_lock(hashtext('aurevia.enqueue_daily_briefs')) then
    return jsonb_build_object('skipped', 'locked');
  end if;

  for r in
    select p.id as user_id, p.timezone as tz, (p_now at time zone p.timezone)::date as local_date,
           jsonb_agg(e.id order by e.investment_day_of_month, e.id) as entry_ids
      from public.profiles p
      join public.investment_journal_entries e on e.user_id = p.id and e.is_active and e.alert_mode = 'daily_brief'
     where not p.email_alerts_opt_out
       and p.email_suppressed_at is null
       and extract(hour from (p_now at time zone p.timezone)) between 7 and 11
       and not exists (select 1 from public.alerts_log a
                        where a.user_id = p.id and a.channel = 'email'
                          and a.dedup_key = 'daily_brief:' || (p_now at time zone p.timezone)::date::text)
     group by p.id, p.timezone
     order by p.id
     limit p_max_users
  loop
    v_result := public.enqueue_alert(r.user_id, 'daily_brief:' || r.local_date::text, 'daily_brief', 'email',
      jsonb_build_object('local_date', r.local_date, 'timezone', r.tz, 'entry_ids', r.entry_ids));
    if v_result = 'created' then v_created := v_created + 1; else v_dup := v_dup + 1; end if;
  end loop;

  return jsonb_build_object('created', v_created, 'skipped_duplicate', v_dup);
end;
$$;

-- ---------------------------------------------------------------------------
-- 6. Événements de fiche -> alertes (même transaction que la modification admin)
--    * in_app (consigné, repris dans les récapitulatifs) : tous les suiveurs actifs
--    * e-mail immédiat : seulement les lignes en mode events_only
-- ---------------------------------------------------------------------------
create or replace function public.assets_emit_events()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_event   text;
  v_email   boolean := false;
  v_key     text;
  v_payload jsonb;
begin
  if new.published_status = 'published' and old.published_status = 'published'
     and new.lifecycle_status is distinct from old.lifecycle_status then
    v_event := 'lifecycle_change'; v_email := true;
  elsif old.published_status = 'published' and new.published_status = 'archived' then
    v_event := 'asset_archived'; v_email := true;
  elsif new.published_status = 'published' and old.published_status = 'published'
     and new.data_as_of is distinct from old.data_as_of then
    v_event := 'asset_updated';
  else
    return null;
  end if;

  v_key := 'asset_event:' || new.id || ':' || v_event || ':' || to_char(new.updated_at at time zone 'UTC', 'YYYYMMDDHH24MISSUS');
  v_payload := jsonb_build_object(
    'asset_id', new.id, 'asset_name', new.name, 'event', v_event,
    'from', case when v_event = 'lifecycle_change' then old.lifecycle_status else old.published_status end,
    'to',   case when v_event = 'lifecycle_change' then new.lifecycle_status else new.published_status end,
    'data_as_of', new.data_as_of, 'source_url', new.source_url, 'changed_at', new.updated_at);

  insert into public.alerts_log (dedup_key, user_id, asset_id, event_type, channel, payload_json, status, sent_at)
  select v_key, f.user_id, new.id, 'asset_event', 'in_app', v_payload, 'sent', now()
    from (select distinct user_id from public.investment_journal_entries where asset_id = new.id and is_active) f
  on conflict (dedup_key, user_id, channel) do nothing;

  if v_email then
    insert into public.alerts_log (dedup_key, user_id, asset_id, event_type, channel, payload_json, status)
    select v_key, f.user_id, new.id, 'asset_event', 'email', v_payload, 'pending'
      from (select distinct e.user_id
              from public.investment_journal_entries e
              join public.profiles p on p.id = e.user_id
             where e.asset_id = new.id and e.is_active and e.alert_mode = 'events_only'
               and not p.email_alerts_opt_out and p.email_suppressed_at is null) f
    on conflict (dedup_key, user_id, channel) do nothing;
  end if;

  return null;
end;
$$;

create trigger assets_emit_events_trg
  after update on public.assets
  for each row execute function public.assets_emit_events();

-- ---------------------------------------------------------------------------
-- 7. Prise d'un lot (verrouillage SKIP LOCKED) + reprise des tâches bloquées
-- ---------------------------------------------------------------------------
create or replace function public.claim_alert_batch(p_batch_id uuid, p_limit integer default 50)
returns table (
  id uuid, user_id uuid, event_type text, dedup_key text, payload_json jsonb, attempts integer,
  email text, timezone text, preferred_currency text, opted_out boolean, suppressed boolean)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
begin
  -- Reprise : une alerte restée « processing » plus de 10 min (crash, timeout) repart en file,
  -- ou passe en échec définitif si le plafond de 5 tentatives est atteint.
  update public.alerts_log
     set status = case when attempts >= 5 then 'failed' else 'pending' end,
         last_error = 'stuck_processing_recovered',
         next_attempt_at = now()
   where status = 'processing'
     and locked_at < now() - interval '10 minutes';

  return query
  with picked as (
    select a.id
      from public.alerts_log a
     where a.status = 'pending' and a.channel = 'email' and a.next_attempt_at <= now()
     order by a.next_attempt_at, a.id
     limit least(greatest(p_limit, 1), 500)
       for update skip locked
  ), upd as (
    update public.alerts_log a
       set status = 'processing', locked_at = now(), attempts = a.attempts + 1, batch_id = p_batch_id
      from picked
     where a.id = picked.id
    returning a.id, a.user_id, a.event_type, a.dedup_key, a.payload_json, a.attempts
  )
  select upd.id, upd.user_id, upd.event_type, upd.dedup_key, upd.payload_json, upd.attempts,
         u.email::text, p.timezone, p.preferred_currency, p.email_alerts_opt_out, (p.email_suppressed_at is not null)
    from upd
    join public.profiles p on p.id = upd.user_id
    left join auth.users u on u.id = upd.user_id;
end;
$$;

-- Clôture d'un lot. Seules les lignes encore « processing » sont modifiées
-- (un double appel ou une ligne déjà reprise n'est jamais écrasé).
--   outcome : sent | failed | deferred | suppressed | cancelled | skipped_duplicate
create or replace function public.complete_alert_batch(p_results jsonb)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer;
begin
  update public.alerts_log a
     set status = case
                    when r.outcome = 'failed' then case when a.attempts >= 5 then 'failed' else 'pending' end
                    when r.outcome = 'deferred' then 'pending'
                    else r.outcome
                  end,
         attempts = case when r.outcome = 'deferred' then greatest(a.attempts - 1, 0) else a.attempts end,
         sent_at = case when r.outcome = 'sent' then now() else a.sent_at end,
         next_attempt_at = case
                             when r.outcome = 'failed' and a.attempts < 5 then now() + interval '5 minutes' * power(2, a.attempts - 1)
                             when r.outcome = 'deferred' then now() + interval '2 minutes'
                             else a.next_attempt_at
                           end,
         last_error = case when r.outcome in ('failed', 'deferred') then left(r.error, 500) else a.last_error end,
         provider_message_id = coalesce(r.provider_id, a.provider_message_id)
    from jsonb_to_recordset(p_results) as r(id uuid, outcome text, error text, provider_id text)
   where a.id = r.id
     and a.status = 'processing'
     and r.outcome in ('sent', 'failed', 'deferred', 'suppressed', 'cancelled', 'skipped_duplicate');
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

-- ---------------------------------------------------------------------------
-- 8. Exclusions e-mail (rebonds durs / plaintes) et désabonnement par lien
-- ---------------------------------------------------------------------------
create or replace function public.suppress_email_address(p_email text, p_reason text)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer;
begin
  if p_reason not in ('hard_bounce', 'complaint') then
    raise exception 'Motif invalide' using errcode = '22023';
  end if;
  update public.profiles p
     set email_suppressed_at = coalesce(p.email_suppressed_at, now()),
         email_suppression_reason = coalesce(p.email_suppression_reason, p_reason)
    from auth.users u
   where u.id = p.id and lower(u.email) = lower(trim(p_email));
  get diagnostics v_count = row_count;
  -- Les alertes en attente pour ces adresses ne partiront pas
  update public.alerts_log a
     set status = 'suppressed'
    from public.profiles p
   where p.id = a.user_id and p.email_suppressed_at is not null
     and a.status = 'pending' and a.channel = 'email';
  return v_count;
end;
$$;

create or replace function public.set_email_opt_out(p_user_id uuid, p_opt_out boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.profiles set email_alerts_opt_out = p_opt_out where id = p_user_id;
  if not found then
    raise exception 'AUREVIA_NOT_FOUND' using errcode = 'P0002';
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- 9. Métriques ADMIN : uniquement des agrégats (aucun identifiant, e-mail ni montant)
-- ---------------------------------------------------------------------------
create or replace function public.admin_alert_metrics(p_days integer default 7)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_since timestamptz := now() - make_interval(days => least(greatest(p_days, 1), 90));
  v_last_batch uuid;
begin
  if not public.is_admin() then
    raise exception 'AUREVIA_FORBIDDEN' using errcode = '42501';
  end if;

  select batch_id into v_last_batch from public.alerts_log
   where batch_id is not null order by locked_at desc nulls last limit 1;

  return jsonb_build_object(
    'period_days', least(greatest(p_days, 1), 90),
    'email_by_status', (select coalesce(jsonb_object_agg(status, n), '{}'::jsonb)
                          from (select status, count(*) n from public.alerts_log
                                 where channel = 'email' and created_at >= v_since group by status) s),
    'email_by_type', (select coalesce(jsonb_object_agg(event_type, n), '{}'::jsonb)
                        from (select event_type, count(*) n from public.alerts_log
                               where channel = 'email' and created_at >= v_since group by event_type) s),
    'in_app_events', (select count(*) from public.alerts_log where channel = 'in_app' and created_at >= v_since),
    'duplicate_hits', (select coalesce(sum(duplicate_hits), 0) from public.alerts_log where coalesce(last_duplicate_at, created_at) >= v_since),
    'backlog', jsonb_build_object(
       'pending', (select count(*) from public.alerts_log where status = 'pending' and channel = 'email'),
       'pending_due', (select count(*) from public.alerts_log where status = 'pending' and channel = 'email' and next_attempt_at <= now()),
       'oldest_pending_minutes', (select floor(extract(epoch from now() - min(created_at)) / 60) from public.alerts_log where status = 'pending' and channel = 'email'),
       'processing', (select count(*) from public.alerts_log where status = 'processing'),
       'stuck', (select count(*) from public.alerts_log where status = 'processing' and locked_at < now() - interval '10 minutes'),
       'retrying', (select count(*) from public.alerts_log where status = 'pending' and attempts > 0)),
    'last_batch', (select jsonb_build_object(
                      'batch_id', v_last_batch,
                      'claimed_at', max(locked_at),
                      'size', count(*),
                      'by_status', (select coalesce(jsonb_object_agg(status, n), '{}'::jsonb)
                                      from (select status, count(*) n from public.alerts_log where batch_id = v_last_batch group by status) s))
                     from public.alerts_log where v_last_batch is not null and batch_id = v_last_batch),
    'exclusions', jsonb_build_object(
       'hard_bounce', (select count(*) from public.profiles where email_suppression_reason = 'hard_bounce'),
       'complaint', (select count(*) from public.profiles where email_suppression_reason = 'complaint'),
       'opt_out', (select count(*) from public.profiles where email_alerts_opt_out)));
end;
$$;

-- Série quotidienne paginée (jours UTC), du plus récent au plus ancien, avant p_before (exclu)
create or replace function public.admin_alert_daily(p_before date default (now() at time zone 'UTC')::date + 1, p_days integer default 14)
returns table (day date, created bigint, sent bigint, failed bigint, suppressed bigint, cancelled bigint, skipped_duplicate bigint, duplicate_hits bigint, in_app bigint)
language plpgsql
stable
security definer
set search_path = ''
as $$
#variable_conflict use_column
begin
  if not public.is_admin() then
    raise exception 'AUREVIA_FORBIDDEN' using errcode = '42501';
  end if;
  return query
  select d::date,
         count(a.id) filter (where a.channel = 'email'),
         count(a.id) filter (where a.channel = 'email' and a.status = 'sent'),
         count(a.id) filter (where a.channel = 'email' and a.status = 'failed'),
         count(a.id) filter (where a.channel = 'email' and a.status = 'suppressed'),
         count(a.id) filter (where a.channel = 'email' and a.status = 'cancelled'),
         count(a.id) filter (where a.channel = 'email' and a.status = 'skipped_duplicate'),
         coalesce(sum(a.duplicate_hits), 0)::bigint,
         count(a.id) filter (where a.channel = 'in_app')
    from generate_series((p_before - least(greatest(p_days, 1), 31))::timestamp, (p_before - 1)::timestamp, interval '1 day') as d
    left join public.alerts_log a
      on a.created_at >= (d::date)::timestamp at time zone 'UTC'
     and a.created_at <  (d::date + 1)::timestamp at time zone 'UTC'
   group by d
   order by d desc;
end;
$$;

-- ---------------------------------------------------------------------------
-- 10. Privilèges
-- ---------------------------------------------------------------------------
revoke execute on function
  public.enqueue_alert(uuid, text, text, text, jsonb, uuid),
  public.digest_candidates(timestamptz, uuid),
  public.is_digest_covered(uuid, uuid, date),
  public.enqueue_monthly_digests(timestamptz, integer),
  public.enqueue_daily_briefs(timestamptz, integer),
  public.assets_emit_events(),
  public.claim_alert_batch(uuid, integer),
  public.complete_alert_batch(jsonb),
  public.suppress_email_address(text, text),
  public.set_email_opt_out(uuid, boolean),
  public.admin_alert_metrics(integer),
  public.admin_alert_daily(date, integer)
from public, anon, authenticated;

grant execute on function
  public.enqueue_alert(uuid, text, text, text, jsonb, uuid),
  public.digest_candidates(timestamptz, uuid),
  public.is_digest_covered(uuid, uuid, date),
  public.enqueue_monthly_digests(timestamptz, integer),
  public.enqueue_daily_briefs(timestamptz, integer),
  public.claim_alert_batch(uuid, integer),
  public.complete_alert_batch(jsonb),
  public.suppress_email_address(text, text),
  public.set_email_opt_out(uuid, boolean)
to service_role;

grant execute on function
  public.admin_alert_metrics(integer),
  public.admin_alert_daily(date, integer)
to authenticated;

-- Le trigger d'événements s'exécute pour l'admin qui modifie une fiche
grant execute on function public.assets_emit_events() to authenticated, service_role;
