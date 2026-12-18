-- =============================================================================
-- Tests de sécurité exécutables (psql). Chaque test lève une exception si KO.
-- Usage : voir scripts/test-db.sh
-- =============================================================================
\set ON_ERROR_STOP on

create schema if not exists t;
grant usage on schema t to anon, authenticated, service_role;

-- Exécute p_sql et ÉCHOUE si la requête réussit (on attend un refus)
create or replace function t.expect_fail(p_sql text, p_label text)
returns void language plpgsql as $$
begin
  begin
    execute p_sql;
  exception when others then
    raise notice 'OK (refusé)  %  -> %', p_label, sqlerrm;
    return;
  end;
  raise exception 'ÉCHEC : % aurait dû être refusé', p_label;
end $$;

-- Exécute p_sql (doit réussir) et vérifie le nombre de lignes affectées si fourni
create or replace function t.expect_rows(p_sql text, p_expected bigint, p_label text)
returns void language plpgsql as $$
declare v bigint;
begin
  execute p_sql;
  get diagnostics v = row_count;
  if v <> p_expected then
    raise exception 'ÉCHEC : % -> % ligne(s), attendu %', p_label, v, p_expected;
  end if;
  raise notice 'OK           %  (% ligne(s))', p_label, v;
end $$;

create or replace function t.expect_count(p_sql text, p_expected bigint, p_label text)
returns void language plpgsql as $$
declare v bigint;
begin
  execute 'select count(*) from (' || p_sql || ') s' into v;
  if v <> p_expected then
    raise exception 'ÉCHEC : % -> %, attendu %', p_label, v, p_expected;
  end if;
  raise notice 'OK           %  (= %)', p_label, v;
end $$;

grant execute on all functions in schema t to anon, authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Fixtures (en superuser)
-- ---------------------------------------------------------------------------
insert into auth.users (id, email, raw_user_meta_data) values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'alice@example.test', '{"display_name":"Alice"}'),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'bob@example.test',   '{}'),
  ('cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'admin@example.test', '{"display_name":"Admin"}');

update public.profiles set role = 'admin' where id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
-- Étape 6 : les fonctions payantes (journal, dossiers, alertes) exigent désormais un plan actif en base.
-- Fixture : ce membre est abonné Investor pour la durée des tests ci-dessous.
update public.profiles set subscription_tier = 'investor', subscription_status = 'active' where id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

do $$ begin
  if (select count(*) from public.profiles) <> 3 then raise exception 'ÉCHEC trigger handle_new_user'; end if;
  raise notice 'OK           profils créés automatiquement à l''inscription';
end $$;

-- ---------------------------------------------------------------------------
-- ALICE (membre)
-- ---------------------------------------------------------------------------
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","role":"authenticated"}', false);

-- Profil : liste blanche
select t.expect_rows($q$update public.profiles set display_name = 'Alice B.', timezone = 'Africa/Abidjan', preferred_currency = 'XOF' where id = auth.uid()$q$, 1, 'Alice modifie ses champs autorisés');
select t.expect_fail($q$update public.profiles set role = 'admin' where id = auth.uid()$q$, 'Alice se promeut admin');
select t.expect_fail($q$update public.profiles set subscription_tier = 'pro' where id = auth.uid()$q$, 'Alice change son plan');
select t.expect_fail($q$update public.profiles set subscription_status = 'active' where id = auth.uid()$q$, 'Alice change son statut');
select t.expect_fail($q$update public.profiles set stripe_customer_id = 'cus_X' where id = auth.uid()$q$, 'Alice change stripe_customer_id');
select t.expect_fail($q$update public.profiles set effective_level = 'advanced' where id = auth.uid()$q$, 'Alice change effective_level');
select t.expect_fail($q$update public.profiles set timezone = 'Mars/Olympus' where id = auth.uid()$q$, 'Fuseau horaire invalide');
select t.expect_rows($q$update public.profiles set display_name = 'pirate' where id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'$q$, 0, 'Alice modifie le profil de Bob (0 ligne)');
select t.expect_count($q$select 1 from public.profiles$q$, 1, 'Alice ne voit que son profil');
select t.expect_fail($q$insert into public.profiles (id) values ('dddddddd-dddd-4ddd-8ddd-dddddddddddd')$q$, 'Alice insère un profil');

-- Catalogue
-- 6 fiches démo publiées (4 en Brique 1, +2 ETF à composition complète en Brique 5)
select t.expect_count($q$select 1 from public.assets$q$, 6, 'Alice voit seulement les actifs publiés');
select t.expect_fail($q$insert into public.assets (name, asset_class, market, currency) values ('x','equity','EU','EUR')$q$, 'Alice crée un actif');

-- Journal
select t.expect_rows($q$insert into public.investment_journal_entries
  (asset_id, account_wrapper, horizon, monthly_amount, monthly_currency, investment_day_of_month, personal_thesis)
  values ('00000000-0000-4000-8000-000000000001','pea','long',150,'EUR',5,'Thèse perso')$q$, 1, 'Alice crée une ligne PEA EUR');
select t.expect_rows($q$insert into public.investment_journal_entries
  (asset_id, account_wrapper, horizon, monthly_amount, monthly_currency, investment_day_of_month)
  values ('00000000-0000-4000-8000-000000000004','brvm_sgi','long',50000,'XOF',28)$q$, 1, 'Alice crée une ligne BRVM XOF');
select t.expect_rows($q$insert into public.investment_journal_entries
  (asset_id, account_wrapper, horizon, monthly_amount, monthly_currency, investment_day_of_month)
  values ('00000000-0000-4000-8000-000000000003','cto','medium',100,'USD',1)$q$, 1, 'Alice crée une ligne CTO USD');
select t.expect_rows($q$insert into public.investment_journal_entries
  (asset_id, account_wrapper, horizon, monthly_amount, monthly_currency, investment_day_of_month)
  values ('00000000-0000-4000-8000-000000000002','pea','short',50,'EUR',10)$q$, 1, 'Alice crée une 2e ligne EUR');
select t.expect_fail($q$insert into public.investment_journal_entries
  (asset_id, account_wrapper, horizon, monthly_amount, monthly_currency, investment_day_of_month)
  values ('00000000-0000-4000-8000-000000000001','pea','long',100,'EUR',29)$q$, 'Jour 29 refusé');
select t.expect_fail($q$insert into public.investment_journal_entries
  (asset_id, account_wrapper, horizon, monthly_amount, monthly_currency, investment_day_of_month)
  values ('00000000-0000-4000-8000-000000000001','pea','long',100,'EUR',0)$q$, 'Jour 0 refusé');
select t.expect_fail($q$insert into public.investment_journal_entries
  (asset_id, account_wrapper, horizon, monthly_amount, monthly_currency, investment_day_of_month)
  values ('00000000-0000-4000-8000-000000000001','pea','long',100,'USD',3)$q$, 'PEA en USD refusé');
select t.expect_fail($q$insert into public.investment_journal_entries
  (asset_id, account_wrapper, horizon, monthly_amount, monthly_currency, investment_day_of_month)
  values ('00000000-0000-4000-8000-000000000003','pea','long',100,'EUR',3)$q$, 'Actif non éligible PEA en PEA refusé');
select t.expect_fail($q$insert into public.investment_journal_entries
  (asset_id, account_wrapper, horizon, monthly_amount, monthly_currency, investment_day_of_month)
  values ('00000000-0000-4000-8000-000000000005','cto','long',100,'EUR',3)$q$, 'Actif en brouillon refusé');
select t.expect_fail($q$insert into public.investment_journal_entries
  (asset_id, account_wrapper, horizon, monthly_amount, monthly_currency, investment_day_of_month)
  values ('00000000-0000-4000-8000-000000000001','cto','long',-5,'EUR',3)$q$, 'Montant négatif refusé');
select t.expect_fail($q$insert into public.investment_journal_entries
  (user_id, asset_id, account_wrapper, horizon, monthly_amount, monthly_currency, investment_day_of_month)
  values ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','00000000-0000-4000-8000-000000000001','cto','long',5,'EUR',3)$q$, 'Alice écrit une ligne au nom de Bob');

-- Totaux séparés par devise (EUR = 150 + 50 = 200 ; jamais additionné avec USD/XOF)
do $$
declare r record; n int := 0;
begin
  for r in select * from public.my_journal_totals() loop
    n := n + 1;
    if r.currency = 'EUR' and (r.monthly_total <> 200 or r.annual_total <> 2400) then raise exception 'ÉCHEC total EUR %', r; end if;
    if r.currency = 'XOF' and r.monthly_total <> 50000 then raise exception 'ÉCHEC total XOF %', r; end if;
    if r.currency = 'USD' and r.monthly_total <> 100 then raise exception 'ÉCHEC total USD %', r; end if;
  end loop;
  if n <> 3 then raise exception 'ÉCHEC : % devises au lieu de 3', n; end if;
  raise notice 'OK           totaux séparés EUR/USD/XOF';
end $$;

-- Révisions
select t.expect_rows($q$insert into public.journal_reviews (journal_entry_id, period_month, note, allocated_amount_note, allocated_currency)
  select id, date '2026-12-01', 'Revue factuelle de décembre', 150, 'EUR' from public.investment_journal_entries where monthly_currency='EUR' and monthly_amount=150$q$, 1, 'Alice ajoute une révision mensuelle');
select t.expect_fail($q$insert into public.journal_reviews (journal_entry_id, period_month, note)
  select id, date '2026-12-01', 'Doublon' from public.investment_journal_entries where monthly_amount=150$q$, 'Deux révisions le même mois refusées');
select t.expect_fail($q$insert into public.journal_reviews (journal_entry_id, period_month, note)
  select id, date '2026-12-15', 'x' from public.investment_journal_entries where monthly_amount=150$q$, 'Période non alignée sur le 1er du mois');
select t.expect_fail($q$insert into public.journal_reviews (journal_entry_id, period_month, note, allocated_amount_note)
  select id, date '2026-11-01', 'x', 10 from public.investment_journal_entries where monthly_amount=150$q$, 'Montant alloué sans devise');

-- Signalement
select t.expect_rows($q$insert into public.anomaly_reports (target_type, target_id, reason)
  values ('asset','00000000-0000-4000-8000-000000000001','data_error')$q$, 1, 'Alice signale une anomalie');
select t.expect_fail($q$insert into public.anomaly_reports (target_type, target_id, reason)
  values ('asset','00000000-0000-4000-8000-000000000001','display_issue')$q$, 'Doublon de signalement ouvert refusé');
select t.expect_fail($q$insert into public.anomaly_reports (target_type, target_id, reason, status)
  values ('course','A1','data_error','resolved')$q$, 'Alice force le statut du signalement');
select t.expect_fail($q$insert into public.anomaly_reports (target_type, target_id, reason)
  values ('asset','00000000-0000-4000-8000-000000000005','data_error')$q$, 'Signalement sur fiche non publiée');
select t.expect_fail($q$insert into public.anomaly_reports (target_type, target_id, reason)
  values ('course','Z9','data_error')$q$, 'Code de cours inconnu');
select t.expect_fail($q$update public.anomaly_reports set status = 'resolved'$q$, 'Alice résout son signalement');

-- Zones interdites
select t.expect_count($q$select 1 from public.billing_events$q$, 0, 'Alice ne lit pas billing_events');
select t.expect_count($q$select 1 from public.admin_audit_logs$q$, 0, 'Alice ne lit pas l''audit');
select t.expect_fail($q$insert into public.learning_progress (user_id, course_code, best_score) values (auth.uid(),'A1',3)$q$, 'Alice écrit son score de quiz');
select t.expect_fail($q$select public.claim_billing_event('evt_x','x','{}')$q$, 'Alice appelle claim_billing_event');
select t.expect_fail($q$select public.apply_stripe_subscription('cus_A','sub_A','active','pro',auth.uid())$q$, 'Alice appelle apply_stripe_subscription');
select t.expect_fail($q$select public.log_admin_action('x.y','t','1','{}')$q$, 'Alice écrit dans l''audit');
select t.expect_fail($q$select public.admin_update_report_status(gen_random_uuid(),'resolved')$q$, 'Alice appelle une fonction admin');

-- ---------------------------------------------------------------------------
-- BOB (autre membre) : isolation
-- ---------------------------------------------------------------------------
select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","role":"authenticated"}', false);
select t.expect_count($q$select 1 from public.investment_journal_entries$q$, 0, 'Bob ne voit pas le journal d''Alice');
select t.expect_count($q$select 1 from public.journal_reviews$q$, 0, 'Bob ne voit pas les révisions d''Alice');
select t.expect_count($q$select 1 from public.anomaly_reports$q$, 0, 'Bob ne voit pas les signalements d''Alice');
select t.expect_rows($q$delete from public.investment_journal_entries$q$, 0, 'Bob supprime le journal d''Alice (0 ligne)');
select t.expect_fail($q$insert into public.journal_reviews (journal_entry_id, user_id, period_month, note)
  select id, 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', date '2026-10-01', 'x' from public.investment_journal_entries$q$, 'Bob nomme user_id (colonne non autorisée)');

-- ---------------------------------------------------------------------------
-- ANON
-- ---------------------------------------------------------------------------
reset role;
set role anon;
select set_config('request.jwt.claims', '', false);
select t.expect_fail($q$select 1 from public.assets$q$, 'anon lit le catalogue');
select t.expect_fail($q$select 1 from public.profiles$q$, 'anon lit les profils');

-- ---------------------------------------------------------------------------
-- ADMIN
-- ---------------------------------------------------------------------------
reset role;
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"cccccccc-cccc-4ccc-8ccc-cccccccccccc","role":"authenticated"}', false);
select t.expect_count($q$select 1 from public.assets$q$, 7, 'Admin voit aussi les brouillons');
select t.expect_count($q$select 1 from public.anomaly_reports$q$, 1, 'Admin voit les signalements');
select t.expect_count($q$select 1 from public.investment_journal_entries$q$, 0, 'Admin ne voit PAS les journaux personnels');
select t.expect_fail($q$update public.profiles set subscription_tier = 'pro' where id = auth.uid()$q$, 'Admin change son propre plan');
select t.expect_fail($q$select public.admin_set_user_role(auth.uid(), 'member')$q$, 'Admin se rétrograde lui-même');

do $$
declare v_id uuid;
begin
  select id into v_id from public.anomaly_reports limit 1;
  perform public.admin_update_report_status(v_id, 'in_review', 'Prise en charge');
  perform public.admin_update_report_status(v_id, 'resolved', 'Corrigé');
  if (select status from public.anomaly_reports where id = v_id) <> 'resolved' then raise exception 'ÉCHEC résolution'; end if;
  if (select count(*) from public.admin_audit_logs where target_id = v_id::text) <> 2 then raise exception 'ÉCHEC audit absent'; end if;
  raise notice 'OK           résolution de signalement + audit atomique';
end $$;

select public.admin_set_user_role('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'subscriber');
select t.expect_count($q$select 1 from public.admin_audit_logs$q$, 3, 'Trois entrées d''audit');
select t.expect_fail($q$update public.admin_audit_logs set action = 'x.y'$q$, 'Admin modifie l''audit');
select t.expect_fail($q$delete from public.admin_audit_logs$q$, 'Admin supprime l''audit');
select t.expect_fail($q$insert into public.admin_audit_logs (admin_id, action, target_type) values (auth.uid(),'fake.entry','x')$q$, 'Admin insère directement dans l''audit');

-- Après résolution, Alice peut re-signaler la même fiche
reset role;
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","role":"authenticated"}', false);
select t.expect_rows($q$insert into public.anomaly_reports (target_type, target_id, reason)
  values ('asset','00000000-0000-4000-8000-000000000001','broken_source')$q$, 1, 'Nouveau signalement après résolution');

-- ---------------------------------------------------------------------------
-- SERVICE_ROLE (backend) : Stripe
-- ---------------------------------------------------------------------------
reset role;
set role service_role;
select set_config('request.jwt.claims', '', false);

do $$
declare r text;
begin
  r := public.claim_billing_event('evt_1', 'customer.subscription.updated', '{"object_id":"sub_A1"}');
  if r <> 'claimed' then raise exception 'ÉCHEC claim 1 : %', r; end if;
  r := public.claim_billing_event('evt_1', 'customer.subscription.updated', '{}');
  if r <> 'in_progress' then raise exception 'ÉCHEC claim concurrent : %', r; end if;
  perform public.finish_billing_event('evt_1', 'failed', 'boom');
  r := public.claim_billing_event('evt_1', 'customer.subscription.updated', '{}');
  if r <> 'claimed' then raise exception 'ÉCHEC reprise après échec : %', r; end if;
  perform public.finish_billing_event('evt_1', 'processed');
  r := public.claim_billing_event('evt_1', 'customer.subscription.updated', '{}');
  if r <> 'duplicate' then raise exception 'ÉCHEC doublon : %', r; end if;
  raise notice 'OK           idempotence webhook (claimed / in_progress / reprise / duplicate)';

  r := public.apply_stripe_subscription('cus_A1', 'sub_A1', 'active', 'investor', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa');
  if r <> 'applied' then raise exception 'ÉCHEC apply : %', r; end if;
  if (select role || '/' || subscription_tier || '/' || subscription_status from public.profiles where id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa')
     <> 'subscriber/investor/active' then raise exception 'ÉCHEC état après activation'; end if;

  -- Upgrade vers un NOUVEL abonnement
  r := public.apply_stripe_subscription('cus_A1', 'sub_A2', 'active', 'pro');
  if r <> 'applied' then raise exception 'ÉCHEC upgrade : %', r; end if;
  -- Événement tardif de l'ANCIEN abonnement annulé : ignoré
  r := public.apply_stripe_subscription('cus_A1', 'sub_A1', 'canceled', 'investor');
  if r <> 'ignored_stale_subscription' then raise exception 'ÉCHEC désordre : %', r; end if;
  if (select subscription_tier from public.profiles where id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa') <> 'pro' then
    raise exception 'ÉCHEC : l''ancien abonnement a écrasé le nouveau';
  end if;
  -- Résiliation du bon abonnement
  r := public.apply_stripe_subscription('cus_A1', 'sub_A2', 'canceled', 'pro');
  if (select role || '/' || subscription_tier from public.profiles where id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa')
     <> 'member/free' then raise exception 'ÉCHEC rétrogradation'; end if;
  -- Un admin abonné reste admin
  r := public.apply_stripe_subscription('cus_C1', 'sub_C1', 'active', 'pro', 'cccccccc-cccc-4ccc-8ccc-cccccccccccc');
  if (select role from public.profiles where id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc') <> 'admin' then raise exception 'ÉCHEC admin rétrogradé'; end if;
  -- Client inconnu
  r := public.apply_stripe_subscription('cus_UNKNOWN', 'sub_Z', 'active', 'pro');
  if r <> 'profile_not_found' then raise exception 'ÉCHEC client inconnu : %', r; end if;
  raise notice 'OK           synchronisation Stripe (activation, upgrade, désordre, résiliation, admin)';
end $$;

select t.expect_fail($q$update public.admin_audit_logs set action = 'x.y'$q$, 'service_role modifie l''audit');
select t.expect_fail($q$delete from public.admin_audit_logs$q$, 'service_role supprime l''audit');
select t.expect_fail($q$truncate public.admin_audit_logs$q$, 'service_role tronque l''audit');

reset role;
select t.expect_fail($q$truncate public.admin_audit_logs$q$, 'Superuser tronque l''audit (trigger)');
select t.expect_fail($q$delete from public.admin_audit_logs$q$, 'Superuser supprime l''audit (trigger)');

-- Suppression en cascade d'un utilisateur : journal/révisions supprimés, audit intact
delete from auth.users where id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
do $$ begin
  if exists (select 1 from public.investment_journal_entries) then raise exception 'ÉCHEC cascade journal'; end if;
  if (select count(*) from public.admin_audit_logs) <> 3 then raise exception 'ÉCHEC audit altéré par la cascade'; end if;
  if (select count(*) from public.anomaly_reports where reporter_id is null) <> 2 then raise exception 'ÉCHEC signalements anonymisés'; end if;
  raise notice 'OK           suppression de compte : données perso effacées, audit et signalements conservés';
end $$;

\echo '=== Tests Brique 1 : OK ==='
