-- =============================================================================
-- Aurévia Horizon — Étape 6 — Formation gratuite permanente, offre payante, droits
--
-- POURQUOI CETTE MIGRATION EST NÉCESSAIRE
-- Les briques précédentes vérifiaient le plan uniquement dans l'application.
-- Or un membre dispose de son jeton Supabase : sans règle en base, un compte
-- repassé en « free » pourrait continuer à écrire dans son journal ou lire les
-- dossiers complets en appelant directement l'API. Exigence de la Brique 1 :
-- « vérification du plan côté serveur ET en base (RLS) ».
--
-- CE QUI CHANGE (sans modifier aucune politique existante) :
--   1. has_paid_access() : droit effectif (admin, ou investor/pro en active/trialing/past_due).
--   2. Politiques RLS RESTRICTIVES ajoutées (combinées en ET avec les existantes) :
--        - écriture du journal et des révisions : offre payante ;
--        - lecture des dossiers complets (asset_details) : offre payante.
--      Lecture et suppression de SES données restent possibles en « free » :
--      rien n'est effacé ni confisqué lors d'un retour au plan gratuit.
--   3. Alertes (Brique 4) : planification et envoi réservés aux comptes payants.
--   La formation (learning_progress, quiz, glossaire) n'est soumise à AUCUNE règle de plan.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- 1. Droit effectif
-- ---------------------------------------------------------------------------
create or replace function public.profile_has_paid_access(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((
    select p.role = 'admin'
        or (p.subscription_status in ('active', 'trialing', 'past_due')
            and p.subscription_tier in ('investor', 'pro'))
      from public.profiles p
     where p.id = p_user_id), false);
$$;

create or replace function public.has_paid_access()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.profile_has_paid_access((select auth.uid()));
$$;

-- ---------------------------------------------------------------------------
-- 2. Politiques restrictives (s'ajoutent aux politiques existantes)
-- ---------------------------------------------------------------------------
create policy journal_paid_insert on public.investment_journal_entries
  as restrictive for insert to authenticated
  with check ((select public.has_paid_access()));

create policy journal_paid_update on public.investment_journal_entries
  as restrictive for update to authenticated
  using ((select public.has_paid_access()))
  with check ((select public.has_paid_access()));

create policy reviews_paid_insert on public.journal_reviews
  as restrictive for insert to authenticated
  with check ((select public.has_paid_access()));

create policy reviews_paid_update on public.journal_reviews
  as restrictive for update to authenticated
  using ((select public.has_paid_access()))
  with check ((select public.has_paid_access()));

create policy asset_details_paid_read on public.asset_details
  as restrictive for select to authenticated
  using ((select public.has_paid_access()));

-- ---------------------------------------------------------------------------
-- 3. Alertes : uniquement pour les comptes payants (ou admin)
--    Corps identiques à la migration 004, plus la condition de plan.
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
     -- Étape 6 : alertes réservées aux comptes payants (ou admin)
     and (p.role = 'admin' or (p.subscription_status in ('active', 'trialing', 'past_due') and p.subscription_tier in ('investor', 'pro')))
     and (p_user_id is null or e.user_id = p_user_id);
$$;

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
       and (p.role = 'admin' or (p.subscription_status in ('active', 'trialing', 'past_due') and p.subscription_tier in ('investor', 'pro')))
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
               and not p.email_alerts_opt_out and p.email_suppressed_at is null
               and (p.role = 'admin' or (p.subscription_status in ('active', 'trialing', 'past_due') and p.subscription_tier in ('investor', 'pro')))) f
    on conflict (dedup_key, user_id, channel) do nothing;
  end if;

  return null;
end;
$$;

-- claim_alert_batch renvoie désormais « entitled » : un membre repassé en free
-- entre la planification et l'envoi ne reçoit pas l'alerte (annulée à l'envoi).
drop function public.claim_alert_batch(uuid, integer);

create or replace function public.claim_alert_batch(p_batch_id uuid, p_limit integer default 50)
returns table (
  id uuid, user_id uuid, event_type text, dedup_key text, payload_json jsonb, attempts integer,
  email text, timezone text, preferred_currency text, opted_out boolean, suppressed boolean, entitled boolean)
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
         u.email::text, p.timezone, p.preferred_currency, p.email_alerts_opt_out, (p.email_suppressed_at is not null),
         public.profile_has_paid_access(p.id)
    from upd
    join public.profiles p on p.id = upd.user_id
    left join auth.users u on u.id = upd.user_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- 4. Privilèges
-- ---------------------------------------------------------------------------
revoke execute on function
  public.profile_has_paid_access(uuid),
  public.has_paid_access(),
  public.claim_alert_batch(uuid, integer)
from public, anon, authenticated;

grant execute on function public.has_paid_access() to authenticated, service_role;
grant execute on function public.profile_has_paid_access(uuid) to service_role;
grant execute on function public.claim_alert_batch(uuid, integer) to service_role;
