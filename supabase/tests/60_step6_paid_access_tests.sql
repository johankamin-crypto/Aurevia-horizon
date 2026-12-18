-- =============================================================================
-- Tests Étape 6 : formation gratuite permanente, droits payants en base,
-- past_due, retour en free (données conservées), admin non bloqué, alertes
-- Requiert 10_ … 50_ (schéma t, actifs démo publiés)
-- =============================================================================
\set ON_ERROR_STOP on

reset role;
insert into auth.users (id, email) values
  ('99999999-0000-4000-8000-000000000001', 'gus@example.test'),   -- membre qui va s'abonner puis repasser en free
  ('99999999-0000-4000-8000-000000000002', 'ines@example.test'),  -- membre gratuit
  ('99999999-0000-4000-8000-000000000003', 'admin2@example.test'); -- admin SANS abonnement Stripe
update public.profiles set role = 'admin' where id = '99999999-0000-4000-8000-000000000003';
update public.profiles set timezone = 'Europe/Paris' where id = '99999999-0000-4000-8000-000000000001';

-- ---------------------------------------------------------------------------
-- INES (free) : formation gratuite, fonctions payantes refusées en base
-- ---------------------------------------------------------------------------
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"99999999-0000-4000-8000-000000000002","role":"authenticated"}', false);

do $$ begin
  if public.has_paid_access() then raise exception 'ÉCHEC : free considéré payant'; end if;
  raise notice 'OK           compte free : has_paid_access() = false';
end $$;
select t.expect_fail($q$insert into public.investment_journal_entries (asset_id, account_wrapper, horizon, monthly_amount, monthly_currency, investment_day_of_month)
  values ('00000000-0000-4000-8000-000000000001','pea','long',100,'EUR',5)$q$, 'Free : écriture dans le journal (appel API direct)');
select t.expect_count($q$select 1 from public.asset_details$q$, 0, 'Free : dossiers complets illisibles via l''API');
select t.expect_count($q$select 1 from public.assets$q$, 6, 'Free : synthèse du catalogue publié lisible');
select t.expect_rows($q$update public.profiles set onboarding_path = 'full', self_declared_level = 'beginner' where id = auth.uid()$q$, 1, 'Free : choix d''onboarding');
select t.expect_rows($q$insert into public.anomaly_reports (target_type, target_id, reason) values ('course', 'B2', 'display_issue')$q$, 1, 'Free : signalement sur un cours');
select t.expect_fail($q$select public.profile_has_paid_access('99999999-0000-4000-8000-000000000001')$q$, 'Free : interroge les droits d''un autre membre');

-- Quiz et progression : aucune condition de plan
reset role;
set role service_role;
select set_config('request.jwt.claims', '', false);
do $$
declare r jsonb;
begin
  r := public.record_quiz_attempt('99999999-0000-4000-8000-000000000002', 'C2', 3, gen_random_uuid());
  if not (r ->> 'completed')::boolean then raise exception 'ÉCHEC quiz free %', r; end if;
  raise notice 'OK           free : quiz enregistré et cours validé (formation gratuite)';
end $$;
reset role;
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"99999999-0000-4000-8000-000000000002","role":"authenticated"}', false);
select t.expect_count($q$select 1 from public.learning_progress where course_code = 'C2' and completed$q$, 1, 'Free : lit sa progression');

-- ---------------------------------------------------------------------------
-- GUS : abonnement actif => past_due => unpaid (free) => données conservées
-- ---------------------------------------------------------------------------
reset role;
set role service_role;
select set_config('request.jwt.claims', '', false);
select public.apply_stripe_subscription('cus_G1', 'sub_G1', 'active', 'investor', '99999999-0000-4000-8000-000000000001');

set role authenticated;
select set_config('request.jwt.claims', '{"sub":"99999999-0000-4000-8000-000000000001","role":"authenticated"}', false);
select t.expect_rows($q$insert into public.investment_journal_entries (asset_id, account_wrapper, horizon, monthly_amount, monthly_currency, investment_day_of_month)
  values ('00000000-0000-4000-8000-000000000001','pea','long',100,'EUR',5)$q$, 1, 'Abonné actif : crée une ligne');
select t.expect_rows($q$insert into public.journal_reviews (journal_entry_id, period_month, note) select id, date '2027-01-01', 'Revue' from public.investment_journal_entries where user_id = auth.uid()$q$, 1, 'Abonné actif : crée une révision');
select t.expect_count($q$select 1 from public.asset_details$q$, 6, 'Abonné actif : lit les dossiers complets publiés');

-- past_due : accès conservé pendant les relances
reset role;
set role service_role;
select public.apply_stripe_subscription('cus_G1', 'sub_G1', 'past_due', 'investor');
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"99999999-0000-4000-8000-000000000001","role":"authenticated"}', false);
select t.expect_rows($q$update public.investment_journal_entries set monthly_amount = 120 where user_id = '99999999-0000-4000-8000-000000000001'$q$, 1, 'past_due : modifie toujours son journal');

-- Alerte planifiée pendant past_due
reset role;
set role service_role;
select set_config('request.jwt.claims', '', false);
do $$
declare r jsonb;
begin
  r := public.enqueue_monthly_digests('2027-02-03 12:00 Europe/Paris');
  if not exists (select 1 from public.alerts_log where user_id = '99999999-0000-4000-8000-000000000001' and event_type = 'monthly_digest') then
    raise exception 'ÉCHEC : past_due sans récapitulatif %', r;
  end if;
  raise notice 'OK           past_due : récapitulatif mensuel toujours planifié';
end $$;

-- Fin des relances : unpaid => free
select public.apply_stripe_subscription('cus_G1', 'sub_G1', 'unpaid', 'investor');
do $$ begin
  if (select role || '/' || subscription_tier || '/' || subscription_status from public.profiles where id = '99999999-0000-4000-8000-000000000001') <> 'member/free/unpaid' then
    raise exception 'ÉCHEC rétrogradation';
  end if;
end $$;

set role authenticated;
select set_config('request.jwt.claims', '{"sub":"99999999-0000-4000-8000-000000000001","role":"authenticated"}', false);
select t.expect_count($q$select 1 from public.investment_journal_entries$q$, 1, 'Retour en free : ligne du journal conservée et lisible');
select t.expect_count($q$select 1 from public.journal_reviews$q$, 1, 'Retour en free : révision conservée et lisible');
select t.expect_count($q$select 1 from public.my_journal_totals()$q$, 1, 'Retour en free : totaux toujours calculables (lecture)');
select t.expect_rows($q$update public.investment_journal_entries set monthly_amount = 1 where user_id = '99999999-0000-4000-8000-000000000001'$q$, 0, 'Retour en free : modification refusée (0 ligne)');
select t.expect_fail($q$insert into public.investment_journal_entries (asset_id, account_wrapper, horizon, monthly_amount, monthly_currency, investment_day_of_month)
  values ('00000000-0000-4000-8000-000000000001','cto','long',5,'EUR',5)$q$, 'Retour en free : nouvelle ligne refusée');
select t.expect_fail($q$insert into public.journal_reviews (journal_entry_id, period_month, note) select id, date '2027-02-01', 'x' from public.investment_journal_entries where user_id = auth.uid()$q$, 'Retour en free : nouvelle révision refusée');
select t.expect_count($q$select 1 from public.asset_details$q$, 0, 'Retour en free : dossiers complets illisibles');

-- Alertes : plus rien de planifié, et une alerte déjà en file n'est plus « entitled » à l'envoi
reset role;
set role service_role;
select set_config('request.jwt.claims', '', false);
do $$
declare
  n int;
  e boolean;
begin
  delete from public.alerts_log where user_id = '99999999-0000-4000-8000-000000000001' and status = 'pending' and event_type <> 'monthly_digest';
  perform public.enqueue_monthly_digests('2027-03-03 12:00 Europe/Paris');
  if exists (select 1 from public.alerts_log where user_id = '99999999-0000-4000-8000-000000000001' and dedup_key = 'monthly_digest:2027-03-05') then
    raise exception 'ÉCHEC : récapitulatif planifié pour un compte free';
  end if;
  select c.entitled into e from public.claim_alert_batch(gen_random_uuid(), 500) c where c.user_id = '99999999-0000-4000-8000-000000000001';
  if e is distinct from false then raise exception 'ÉCHEC : alerte en file encore autorisée (%).', e; end if;
  perform public.complete_alert_batch((select jsonb_agg(jsonb_build_object('id', id, 'outcome', 'cancelled')) from public.alerts_log where status = 'processing'));
  raise notice 'OK           retour en free : plus de planification ; alerte déjà en file marquée non autorisée à l''envoi';
end $$;

reset role;
update public.investment_journal_entries set alert_mode = 'events_only' where user_id = '99999999-0000-4000-8000-000000000001';
update public.assets set lifecycle_status = 'suspended' where id = '00000000-0000-4000-8000-000000000001';
do $$ begin
  if exists (select 1 from public.alerts_log where user_id = '99999999-0000-4000-8000-000000000001' and event_type = 'asset_event' and channel = 'email') then
    raise exception 'ÉCHEC : e-mail d''événement pour un compte free';
  end if;
  if not exists (select 1 from public.alerts_log where user_id = '99999999-0000-4000-8000-000000000001' and event_type = 'asset_event' and channel = 'in_app') then
    raise exception 'ÉCHEC : événement non consigné';
  end if;
  raise notice 'OK           retour en free : événement consigné, aucun e-mail payant';
end $$;
update public.assets set lifecycle_status = 'active' where id = '00000000-0000-4000-8000-000000000001';

-- paused => free également
set role service_role;
select set_config('request.jwt.claims', '', false);
select public.apply_stripe_subscription('cus_G1', 'sub_G1', 'active', 'pro');
select public.apply_stripe_subscription('cus_G1', 'sub_G1', 'paused', 'pro');
do $$ begin
  if public.profile_has_paid_access('99999999-0000-4000-8000-000000000001') then raise exception 'ÉCHEC paused'; end if;
  raise notice 'OK           paused => plus de droits payants';
end $$;

-- Ré-abonnement : accès retrouvé, données intactes
select public.apply_stripe_subscription('cus_G1', 'sub_G2', 'active', 'investor');
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"99999999-0000-4000-8000-000000000001","role":"authenticated"}', false);
select t.expect_rows($q$update public.investment_journal_entries set monthly_amount = 130 where user_id = '99999999-0000-4000-8000-000000000001'$q$, 1, 'Ré-abonnement : journal de nouveau modifiable, données intactes');

-- Suppression volontaire possible même en free (aucune donnée prisonnière)
reset role;
set role service_role;
select public.apply_stripe_subscription('cus_G1', 'sub_G2', 'canceled', 'investor');
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"99999999-0000-4000-8000-000000000001","role":"authenticated"}', false);
select t.expect_rows($q$delete from public.investment_journal_entries where user_id = '99999999-0000-4000-8000-000000000001'$q$, 1, 'Free : supprime volontairement sa ligne');

-- ---------------------------------------------------------------------------
-- ADMIN sans abonnement : jamais bloqué
-- ---------------------------------------------------------------------------
select set_config('request.jwt.claims', '{"sub":"99999999-0000-4000-8000-000000000003","role":"authenticated"}', false);
do $$ begin
  if not public.has_paid_access() then raise exception 'ÉCHEC : admin sans abonnement bloqué'; end if;
  perform public.admin_alert_metrics(7);
  perform public.asset_publication_errors('00000000-0000-4000-8000-000000000006');
  raise notice 'OK           admin sans abonnement Stripe : administration et fonctions membres accessibles';
end $$;
do $$ begin
  if (select count(*) from public.asset_details) <= (select count(*) from public.assets where published_status = 'published') then
    raise exception 'ÉCHEC : admin sans abonnement ne voit pas les dossiers non publiés';
  end if;
  raise notice 'OK           admin sans abonnement : lit tous les dossiers, brouillons compris';
end $$;

-- trialing = accès payant
reset role;
update public.profiles set subscription_tier = 'pro', subscription_status = 'trialing' where id = '99999999-0000-4000-8000-000000000002';
do $$ begin
  if not public.profile_has_paid_access('99999999-0000-4000-8000-000000000002') then raise exception 'ÉCHEC trialing'; end if;
  update public.profiles set subscription_tier = 'investor', subscription_status = 'incomplete' where id = '99999999-0000-4000-8000-000000000002';
  if public.profile_has_paid_access('99999999-0000-4000-8000-000000000002') then raise exception 'ÉCHEC incomplete'; end if;
  raise notice 'OK           trialing => accès ; incomplete => pas d''accès';
end $$;

\echo '=== Tests Étape 6 : OK ==='

