-- =============================================================================
-- Tests Étape 7 : langue du profil (fr/en/es), liste blanche, inscription,
-- file d'envoi avec langue, détecteur d'injonctions trilingue
-- =============================================================================
\set ON_ERROR_STOP on

reset role;
select set_config('request.jwt.claims', '', false);

-- Inscription : langue reprise des métadonnées (valide), ignorée sinon, absente => NULL
insert into auth.users (id, email, raw_user_meta_data) values
  ('77777777-0000-4000-8000-000000000001', 'hana@example.test', '{"locale":"es"}'),
  ('77777777-0000-4000-8000-000000000002', 'ivo@example.test',  '{"locale":"de"}'),
  ('77777777-0000-4000-8000-000000000003', 'jade@example.test', '{}'),
  ('77777777-0000-4000-8000-000000000004', 'kim@example.test',  '{"locale":"EN"}');
do $$ begin
  if (select locale from public.profiles where id = '77777777-0000-4000-8000-000000000001') is distinct from 'es' then raise exception 'ÉCHEC locale es à l''inscription'; end if;
  if (select locale from public.profiles where id = '77777777-0000-4000-8000-000000000002') is not null then raise exception 'ÉCHEC locale invalide acceptée'; end if;
  if (select locale from public.profiles where id = '77777777-0000-4000-8000-000000000003') is not null then raise exception 'ÉCHEC locale par défaut'; end if;
  if (select locale from public.profiles where id = '77777777-0000-4000-8000-000000000004') is distinct from 'en' then raise exception 'ÉCHEC casse de la locale'; end if;
  raise notice 'OK           inscription : es repris, valeur inconnue => NULL (repli), absente => NULL, casse normalisée';
end $$;

-- Le membre change SA langue ; jamais celle d'un autre ; jamais une valeur hors liste
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"77777777-0000-4000-8000-000000000003","role":"authenticated"}', false);
select t.expect_rows($q$update public.profiles set locale = 'en' where id = auth.uid()$q$, 1, 'Membre : choisit sa langue (en)');
select t.expect_rows($q$update public.profiles set locale = null where id = auth.uid()$q$, 1, 'Membre : revient au repli automatique (NULL)');
select t.expect_fail($q$update public.profiles set locale = 'de' where id = auth.uid()$q$, 'Membre : langue hors liste refusée');
select t.expect_fail($q$update public.profiles set locale = 'fr; drop table x' where id = auth.uid()$q$, 'Membre : valeur arbitraire refusée');
select t.expect_rows($q$update public.profiles set locale = 'fr' where id = '77777777-0000-4000-8000-000000000001'$q$, 0, 'Membre : ne modifie pas la langue d''un autre (RLS)');
select t.expect_fail($q$update public.profiles set locale = 'en', subscription_tier = 'pro' where id = auth.uid()$q$, 'Membre : langue + champ protégé dans la même requête => refus');
select t.expect_count($q$select 1 from public.profiles where id = auth.uid() and subscription_tier = 'free'$q$, 1, 'Membre : plan inchangé après tentative');

reset role;
set role anon;
select set_config('request.jwt.claims', '', false);
select t.expect_fail($q$update public.profiles set locale = 'en'$q$, 'Anonyme : aucune écriture de langue');
reset role;

-- File d'envoi : la langue du membre est renvoyée (repli fr si NULL)
update public.profiles set subscription_tier = 'investor', subscription_status = 'active' where id in ('77777777-0000-4000-8000-000000000001', '77777777-0000-4000-8000-000000000003');
update public.profiles set locale = null where id = '77777777-0000-4000-8000-000000000003';
set role service_role;
do $$
declare
  v_es text;
  v_null text;
begin
  perform public.enqueue_alert('77777777-0000-4000-8000-000000000001', 'onboarding_welcome', 'onboarding_welcome', 'email', '{"path":"full"}');
  perform public.enqueue_alert('77777777-0000-4000-8000-000000000003', 'onboarding_welcome', 'onboarding_welcome', 'email', '{"path":"full"}');
  update public.alerts_log set next_attempt_at = now() - interval '1 minute' where user_id in ('77777777-0000-4000-8000-000000000001', '77777777-0000-4000-8000-000000000003');
  create temp table claimed on commit drop as select * from public.claim_alert_batch(gen_random_uuid(), 500);
  select c.locale into v_es from claimed c where c.user_id = '77777777-0000-4000-8000-000000000001';
  select c.locale into v_null from claimed c where c.user_id = '77777777-0000-4000-8000-000000000003';
  if v_es is distinct from 'es' then raise exception 'ÉCHEC locale es dans la file (%)', v_es; end if;
  if v_null is distinct from 'fr' then raise exception 'ÉCHEC repli fr dans la file (%)', v_null; end if;
  perform public.complete_alert_batch((select jsonb_agg(jsonb_build_object('id', id, 'outcome', 'cancelled')) from claimed));
  raise notice 'OK           claim_alert_batch : langue du membre renvoyée, repli fr si non choisie';
end $$;
reset role;

-- Détecteur trilingue (miroir de compliance.ts)
do $$
declare
  v text;
  must_match text[] := array[
    'Ce titre est à acheter', 'Rendement garanti',
    'Buy now before it is too late', 'A guaranteed return of 8%', 'Ideal entry point', 'A risk-free investment', 'You should buy this ETF', 'Don''t miss this',
    'Compre ya este ETF', 'Rentabilidad garantizada', 'Punto de entrada ideal', 'Inversión sin riesgo', 'Hay que comprar', 'No se lo pierda', 'Señal de compra'
  ];
  must_not_match text[] := array[
    'Investir comporte un risque de perte en capital.',
    'Investing carries a risk of capital loss.',
    'It does not remove any risk and predicts nothing.',
    'A limit order sets the maximum price when buying.',
    'Invertir conlleva un riesgo de pérdida de capital.',
    'No constituye una recomendación para comprar o vender.',
    'Puede suscribirse en cualquier momento, sin haber terminado los cursos.',
    'Un importe garantizado por la bolsa no existe.',
    'Una orden limitada fija el precio máximo en la compra.'
  ];
begin
  foreach v in array must_match loop
    if not public.contains_prescriptive_language(v) then raise exception 'ÉCHEC non détecté : %', v; end if;
  end loop;
  foreach v in array must_not_match loop
    if public.contains_prescriptive_language(v) then raise exception 'ÉCHEC faux positif : %', v; end if;
  end loop;
  raise notice 'OK           détecteur d''injonctions : fr, en, es détectés ; formulations sobres non signalées';
end $$;

-- Une fiche rédigée en anglais avec une injonction ne peut plus être publiée
do $$
declare v_errors text[];
begin
  update public.asset_details set thesis_summary = 'Strong fundamentals, buy now.' where asset_id = '00000000-0000-4000-8000-000000000003';
  set local role service_role;
  v_errors := public.asset_publication_errors('00000000-0000-4000-8000-000000000003');
  if not ('prescriptive_language' = any (v_errors)) then raise exception 'ÉCHEC publication en anglais injonctive (%)', v_errors; end if;
  raise notice 'OK           publication : injonction en anglais bloquée par asset_publication_errors()';
end $$;
reset role;
update public.asset_details set thesis_summary = null where asset_id = '00000000-0000-4000-8000-000000000003' and thesis_summary = 'Strong fundamentals, buy now.';

-- Inventaire exact du schéma final et RLS, sans effacer le contrôle historique.
do $$
declare expected text[]:=array['admin_audit_logs','agent_messages','agent_usage_events','alerts_log','anomaly_reports','asset_details','assets','billing_checkout_intents','billing_events','billing_state_observations','intensive_enrollments','intensive_progress','investment_journal_entries','journal_reviews','learning_profiles','learning_progress','portfolio_manual_quotes','portfolio_transactions','profiles','real_estate_projects','reference_instruments','tracked_portfolios','withdrawal_requests'];
  actual text[];
  locales text[];
begin
  select array_agg(table_name::text order by table_name::text) into locales from information_schema.columns where table_schema='public' and column_name='locale';
  if locales is distinct from array['profiles','withdrawal_requests']::text[] then
    raise exception 'ÉCHEC colonnes locale : %',locales;
  end if;
  select array_agg(c.relname::text order by c.relname::text) into actual
  from pg_class c join pg_namespace n on n.oid=c.relnamespace
  where n.nspname='public' and c.relkind='r';
  if actual is distinct from expected then raise exception 'ÉCHEC inventaire du schéma : %',actual; end if;
  if exists(select 1 from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind='r' and not c.relrowsecurity) then
    raise exception 'ÉCHEC table publique sans RLS';
  end if;
  raise notice 'OK inventaire exact 23 tables, toutes RLS';
end $$;

\echo '=== Tests Étape 7 : OK ==='
\echo '=== TOUS LES TESTS DE SÉCURITÉ SONT PASSÉS ==='
