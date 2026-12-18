-- =============================================================================
-- Tests Brique 4 : planification par fuseau, consolidation, anti-doublon, file,
-- reprise, plafond de relances, événements de fiche, exclusions, métriques admin
-- Requiert 10_ (schéma t, admin cccc…) et le seed (actifs démo publiés)
-- =============================================================================
\set ON_ERROR_STOP on

reset role;
insert into auth.users (id, email) values ('ffffffff-ffff-4fff-8fff-ffffffffffff', 'fay@example.test');
update public.profiles set timezone = 'Europe/Paris' where id = 'ffffffff-ffff-4fff-8fff-ffffffffffff';
-- Étape 6 : les fonctions payantes (journal, dossiers, alertes) exigent désormais un plan actif en base.
-- Fixture : ce membre est abonné Investor pour la durée des tests ci-dessous.
update public.profiles set subscription_tier = 'investor', subscription_status = 'active' where id = 'ffffffff-ffff-4fff-8fff-ffffffffffff';

-- Lignes de Fay (insérées côté serveur)
insert into public.investment_journal_entries (id, user_id, asset_id, account_wrapper, horizon, monthly_amount, monthly_currency, investment_day_of_month, alert_mode, is_active) values
  ('f0000000-0000-4000-8000-000000000005', 'ffffffff-ffff-4fff-8fff-ffffffffffff', '00000000-0000-4000-8000-000000000001', 'pea',      'long',   100,   'EUR', 5,  'monthly_digest', true),
  ('f0000000-0000-4000-8000-000000000006', 'ffffffff-ffff-4fff-8fff-ffffffffffff', '00000000-0000-4000-8000-000000000004', 'brvm_sgi', 'long',   50000, 'XOF', 6,  'monthly_digest', true),
  ('f0000000-0000-4000-8000-000000000020', 'ffffffff-ffff-4fff-8fff-ffffffffffff', '00000000-0000-4000-8000-000000000003', 'cto',      'medium', 100,   'USD', 20, 'monthly_digest', true),
  ('f0000000-0000-4000-8000-000000000010', 'ffffffff-ffff-4fff-8fff-ffffffffffff', '00000000-0000-4000-8000-000000000002', 'pea',      'long',   30,    'EUR', 10, 'events_only',    true),
  ('f0000000-0000-4000-8000-000000000099', 'ffffffff-ffff-4fff-8fff-ffffffffffff', '00000000-0000-4000-8000-000000000001', 'cto',      'short',  10,    'EUR', 5,  'monthly_digest', false);

set role service_role;
select set_config('request.jwt.claims', '', false);

create temp table digest_of_fay as select * from public.alerts_log where false;

do $$
declare
  fay uuid := 'ffffffff-ffff-4fff-8fff-ffffffffffff';
  r   jsonb;
  p   jsonb;
begin
  -- Avant la fenêtre (2 janvier, 12 h Paris) : rien
  r := public.enqueue_monthly_digests('2027-01-02 12:00 Europe/Paris');
  if (r ->> 'created')::int <> 0 then raise exception 'ÉCHEC : digest trop tôt %', r; end if;

  -- Dans la fenêtre 24–48 h avant le 5 janvier (3 janvier, 12 h Paris)
  r := public.enqueue_monthly_digests('2027-01-03 12:00 Europe/Paris');
  if (r ->> 'created')::int <> 1 then raise exception 'ÉCHEC création %', r; end if;
  select payload_json into p from public.alerts_log where user_id = fay and event_type = 'monthly_digest';
  if jsonb_array_length(p -> 'entry_ids') <> 2 then raise exception 'ÉCHEC consolidation (lignes du 5 et du 6 attendues) %', p; end if;
  if p -> 'entry_ids' ? 'f0000000-0000-4000-8000-000000000020' then raise exception 'ÉCHEC : ligne du 20 incluse trop tôt'; end if;
  if p -> 'entry_ids' ? 'f0000000-0000-4000-8000-000000000010' then raise exception 'ÉCHEC : ligne events_only incluse'; end if;
  if p -> 'entry_ids' ? 'f0000000-0000-4000-8000-000000000099' then raise exception 'ÉCHEC : ligne inactive incluse'; end if;
  if p::text ~ '50000|100' then raise exception 'ÉCHEC : montants stockés dans la file %', p; end if;
  raise notice 'OK           un seul récapitulatif consolidé pour les lignes du 5 et du 6 (sans montants dans la file)';

  -- Rejeu du même cron : rien de nouveau
  r := public.enqueue_monthly_digests('2027-01-03 12:30 Europe/Paris');
  if (r ->> 'created')::int <> 0 then raise exception 'ÉCHEC rejeu %', r; end if;
  -- Fenêtre de la ligne du 6 (4 janvier) : déjà couverte par le récapitulatif consolidé
  r := public.enqueue_monthly_digests('2027-01-04 12:00 Europe/Paris');
  if (r ->> 'created')::int <> 0 then raise exception 'ÉCHEC : ligne du 6 renvoyée %', r; end if;
  raise notice 'OK           rejeux et fenêtres suivantes du même groupe : aucun nouveau message';
end $$;

-- Changement de fuseau : Paris -> New York, puis Kiritimati (UTC+14) : jamais de doublon
reset role;
update public.profiles set timezone = 'America/New_York' where id = 'ffffffff-ffff-4fff-8fff-ffffffffffff';
set role service_role;
do $$
declare r jsonb;
begin
  -- 4 janvier 03:00 UTC = 3 janvier 22:00 à New York : dans la fenêtre NY du 5 janvier
  r := public.enqueue_monthly_digests('2027-01-04 03:00+00');
  if (r ->> 'created')::int <> 0 then raise exception 'ÉCHEC doublon après changement de fuseau (NY) %', r; end if;
end $$;
reset role;
update public.profiles set timezone = 'Pacific/Kiritimati' where id = 'ffffffff-ffff-4fff-8fff-ffffffffffff';
set role service_role;
do $$
declare r jsonb;
begin
  -- 3 janvier 00:30 heure de Kiritimati : dans sa fenêtre du 5 janvier
  r := public.enqueue_monthly_digests('2027-01-03 00:30 Pacific/Kiritimati');
  if (r ->> 'created')::int <> 0 then raise exception 'ÉCHEC doublon après changement de fuseau (+14) %', r; end if;
  -- La ligne du 20 a sa propre fenêtre, calculée dans le NOUVEAU fuseau
  r := public.enqueue_monthly_digests('2027-01-18 12:00 Pacific/Kiritimati');
  if (r ->> 'created')::int <> 1 then raise exception 'ÉCHEC fenêtre du 20 dans le nouveau fuseau %', r; end if;
  r := public.enqueue_monthly_digests('2027-01-17 12:00 Pacific/Kiritimati');
  if (r ->> 'created')::int <> 0 then raise exception 'ÉCHEC : trop tôt dans le nouveau fuseau %', r; end if;
  raise notice 'OK           changement de fuseau : fenêtres recalculées, aucun doublon pour une même période';
end $$;

-- Passage de mois : le 30 janvier, la ligne du 1er février (ajoutée) est due
reset role;
update public.profiles set timezone = 'Europe/Paris' where id = 'ffffffff-ffff-4fff-8fff-ffffffffffff';
insert into public.investment_journal_entries (id, user_id, asset_id, account_wrapper, horizon, monthly_amount, monthly_currency, investment_day_of_month, alert_mode)
values ('f0000000-0000-4000-8000-000000000001', 'ffffffff-ffff-4fff-8fff-ffffffffffff', '00000000-0000-4000-8000-000000000003', 'cto', 'long', 20, 'USD', 1, 'monthly_digest');
set role service_role;
do $$
declare r jsonb;
begin
  r := public.enqueue_monthly_digests('2027-01-30 12:00 Europe/Paris');
  if (r ->> 'created')::int <> 1 then raise exception 'ÉCHEC passage de mois %', r; end if;
  if not exists (select 1 from public.alerts_log where dedup_key = 'monthly_digest:2027-02-01') then raise exception 'ÉCHEC clé février'; end if;
  raise notice 'OK           passage de mois (fenêtre du 1er février ouverte le 30 janvier)';
end $$;

-- Anti-doublon strict sur (dedup_key, user_id, channel)
do $$
declare v text;
begin
  v := public.enqueue_alert('ffffffff-ffff-4fff-8fff-ffffffffffff', 'onboarding_welcome', 'onboarding_welcome', 'email', '{"path":"full"}');
  if v <> 'created' then raise exception 'ÉCHEC bienvenue %', v; end if;
  v := public.enqueue_alert('ffffffff-ffff-4fff-8fff-ffffffffffff', 'onboarding_welcome', 'onboarding_welcome', 'email', '{"path":"direct"}');
  if v <> 'skipped_duplicate' then raise exception 'ÉCHEC doublon %', v; end if;
  if (select duplicate_hits from public.alerts_log where dedup_key = 'onboarding_welcome') <> 1 then raise exception 'ÉCHEC compteur doublon'; end if;
  if (select payload_json ->> 'path' from public.alerts_log where dedup_key = 'onboarding_welcome') <> 'full' then raise exception 'ÉCHEC : le rejeu a écrasé l''original'; end if;
  raise notice 'OK           rejeu même dedup_key : skipped_duplicate journalisé, original intact';
end $$;

-- Brief quotidien
reset role;
update public.investment_journal_entries set alert_mode = 'daily_brief' where id = 'f0000000-0000-4000-8000-000000000020';
set role service_role;
do $$
declare r jsonb;
begin
  r := public.enqueue_daily_briefs('2027-01-10 06:30 Europe/Paris');
  if (r ->> 'created')::int <> 0 then raise exception 'ÉCHEC brief avant 7 h %', r; end if;
  r := public.enqueue_daily_briefs('2027-01-10 08:00 Europe/Paris');
  if (r ->> 'created')::int <> 1 then raise exception 'ÉCHEC brief %', r; end if;
  r := public.enqueue_daily_briefs('2027-01-10 10:00 Europe/Paris');
  if (r ->> 'created')::int <> 0 or (r ->> 'skipped_duplicate')::int <> 0 then raise exception 'ÉCHEC brief unique par jour %', r; end if;
  raise notice 'OK           brief quotidien : un seul par jour local, pas avant 7 h';
end $$;

-- ---------------------------------------------------------------------------
-- File : prise de lot, échec, backoff, plafond, reprise des bloqués
-- ---------------------------------------------------------------------------
do $$
declare
  b1 uuid := gen_random_uuid();
  n  int;
  v_id uuid;
begin
  select count(*) into n from public.claim_alert_batch(b1, 2);
  if n <> 2 then raise exception 'ÉCHEC taille de lot %', n; end if;
  if (select count(*) from public.alerts_log where batch_id = b1 and status = 'processing' and attempts = 1) <> 2 then raise exception 'ÉCHEC verrouillage'; end if;

  select id into v_id from public.alerts_log where batch_id = b1 order by id limit 1;
  perform public.complete_alert_batch(jsonb_build_array(
    jsonb_build_object('id', v_id, 'outcome', 'failed', 'error', 'HTTP 500'),
    jsonb_build_object('id', (select id from public.alerts_log where batch_id = b1 and id <> v_id), 'outcome', 'sent', 'provider_id', 're_123')));
  if (select status from public.alerts_log where id = v_id) <> 'pending' then raise exception 'ÉCHEC relance'; end if;
  if (select next_attempt_at from public.alerts_log where id = v_id) <= now() then raise exception 'ÉCHEC backoff'; end if;
  if (select count(*) from public.alerts_log where batch_id = b1 and status = 'sent' and sent_at is not null) <> 1 then raise exception 'ÉCHEC envoi'; end if;

  -- Double clôture : sans effet
  n := public.complete_alert_batch(jsonb_build_array(jsonb_build_object('id', v_id, 'outcome', 'sent')));
  if n <> 0 then raise exception 'ÉCHEC double clôture'; end if;
  raise notice 'OK           lot : verrou, échec => relance différée, envoi, double clôture ignorée';

  -- Plafond : 5e tentative en échec => failed définitif
  update public.alerts_log set attempts = 4, next_attempt_at = now() - interval '1 minute' where id = v_id;
  perform public.claim_alert_batch(gen_random_uuid(), 500);
  perform public.complete_alert_batch(jsonb_build_array(jsonb_build_object('id', v_id, 'outcome', 'failed', 'error', 'HTTP 500')));
  if (select status || '/' || attempts from public.alerts_log where id = v_id) <> 'failed/5' then
    raise exception 'ÉCHEC plafond : %', (select status || '/' || attempts from public.alerts_log where id = v_id);
  end if;
  raise notice 'OK           plafond de 5 tentatives => failed';
end $$;

reset role;
-- Simule un worker mort pendant l'envoi
update public.alerts_log set status = 'processing', locked_at = now() - interval '15 minutes', attempts = 1
 where dedup_key = 'onboarding_welcome';
set role service_role;
do $$
declare n int;
begin
  select count(*) into n from public.claim_alert_batch(gen_random_uuid(), 500) c where c.dedup_key = 'onboarding_welcome';
  if n <> 1 then raise exception 'ÉCHEC reprise du bloqué'; end if;
  if (select attempts from public.alerts_log where dedup_key = 'onboarding_welcome') <> 2 then raise exception 'ÉCHEC compteur après reprise'; end if;
  perform public.complete_alert_batch((select jsonb_agg(jsonb_build_object('id', id, 'outcome', 'skipped_duplicate')) from public.alerts_log where status = 'processing'));
  if (select status from public.alerts_log where dedup_key = 'onboarding_welcome') <> 'skipped_duplicate' then raise exception 'ÉCHEC skipped_duplicate'; end if;
  raise notice 'OK           tâche bloquée en processing reprise ; renvoi détecté comme déjà fait => skipped_duplicate';
end $$;

-- ---------------------------------------------------------------------------
-- Événements de fiche
-- ---------------------------------------------------------------------------
reset role;
update public.assets set lifecycle_status = 'suspended' where id = '00000000-0000-4000-8000-000000000002';
do $$ begin
  if (select count(*) from public.alerts_log where user_id = 'ffffffff-ffff-4fff-8fff-ffffffffffff' and event_type = 'asset_event' and channel = 'in_app') <> 1 then raise exception 'ÉCHEC événement in_app'; end if;
  if (select count(*) from public.alerts_log where user_id = 'ffffffff-ffff-4fff-8fff-ffffffffffff' and event_type = 'asset_event' and channel = 'email' and status = 'pending') <> 1 then raise exception 'ÉCHEC e-mail events_only'; end if;
  raise notice 'OK           suspension de cotation : événement consigné + e-mail pour la ligne en mode events_only';
end $$;
update public.assets set data_as_of = date '2026-12-15' where id = '00000000-0000-4000-8000-000000000001';
do $$ begin
  if exists (select 1 from public.alerts_log where event_type = 'asset_event' and channel = 'email' and payload_json ->> 'event' = 'asset_updated') then
    raise exception 'ÉCHEC : simple mise à jour envoyée par e-mail';
  end if;
  raise notice 'OK           simple mise à jour de fiche : consignée sans e-mail (anti-fatigue)';
end $$;

-- ---------------------------------------------------------------------------
-- Exclusions et préférences
-- ---------------------------------------------------------------------------
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"ffffffff-ffff-4fff-8fff-ffffffffffff","role":"authenticated"}', false);
select t.expect_rows($q$update public.profiles set email_alerts_opt_out = true where id = auth.uid()$q$, 1, 'Fay coupe ses e-mails d''alerte');
select t.expect_fail($q$update public.profiles set email_suppressed_at = null, email_suppression_reason = null where id = auth.uid()$q$, 'Fay lève elle-même une exclusion');
select t.expect_fail($q$select public.enqueue_alert(auth.uid(), 'x', 'x', 'email', '{}')$q$, 'Fay met une alerte en file');
select t.expect_fail($q$select * from public.claim_alert_batch(gen_random_uuid(), 10)$q$, 'Fay prend un lot');
select t.expect_fail($q$select public.suppress_email_address('dana@example.test', 'complaint')$q$, 'Fay exclut une autre adresse');
select t.expect_fail($q$select public.admin_alert_metrics(7)$q$, 'Fay lit les métriques admin');
select t.expect_count($q$select 1 from public.alerts_log where user_id <> auth.uid()$q$, 0, 'Fay ne voit que ses alertes');
reset role;
do $$ begin
  if (select email_opt_out_at from public.profiles where id = 'ffffffff-ffff-4fff-8fff-ffffffffffff') is null then raise exception 'ÉCHEC date opt-out'; end if;
end $$;

set role service_role;
do $$
declare r jsonb;
begin
  r := public.enqueue_monthly_digests('2027-02-03 12:00 Europe/Paris');
  if (r ->> 'created')::int <> 0 then raise exception 'ÉCHEC : e-mail planifié malgré l''opt-out %', r; end if;
  raise notice 'OK           opt-out : plus aucun récapitulatif planifié';
end $$;
reset role;
update public.profiles set email_alerts_opt_out = false where id = 'ffffffff-ffff-4fff-8fff-ffffffffffff';
set role service_role;
do $$
declare n int;
begin
  perform public.enqueue_alert('ffffffff-ffff-4fff-8fff-ffffffffffff', 'test:pending', 'asset_event', 'email', '{}');
  n := public.suppress_email_address('  FAY@example.test ', 'hard_bounce');
  if n <> 1 then raise exception 'ÉCHEC exclusion (casse/espaces)'; end if;
  if (select status from public.alerts_log where dedup_key = 'test:pending') <> 'suppressed' then raise exception 'ÉCHEC : alerte en attente non neutralisée'; end if;
  if (public.enqueue_monthly_digests('2027-02-03 12:00 Europe/Paris') ->> 'created')::int <> 0 then raise exception 'ÉCHEC : planifié malgré rebond'; end if;
  raise notice 'OK           rebond dur : adresse exclue, alertes en attente neutralisées, plus de planification';
end $$;

-- ---------------------------------------------------------------------------
-- Métriques admin : agrégats uniquement
-- ---------------------------------------------------------------------------
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"cccccccc-cccc-4ccc-8ccc-cccccccccccc","role":"authenticated"}', false);
do $$
declare m jsonb; n int;
begin
  m := public.admin_alert_metrics(30);
  if m::text ~ 'ffffffff|fay@|f0000000' then raise exception 'ÉCHEC : données personnelles dans les métriques %', m; end if;
  if (m -> 'exclusions' ->> 'hard_bounce')::int < 1 or (m ->> 'duplicate_hits')::int < 1 or m -> 'last_batch' ->> 'batch_id' is null then
    raise exception 'ÉCHEC métriques %', m;
  end if;
  select count(*) into n from public.admin_alert_daily((now() at time zone 'UTC')::date + 1, 7);
  if n <> 7 then raise exception 'ÉCHEC série quotidienne %', n; end if;
  raise notice 'OK           métriques admin agrégées (aucun identifiant ni e-mail) et série quotidienne paginée';
end $$;

reset role;
\echo '=== Tests Brique 4 : OK ==='

