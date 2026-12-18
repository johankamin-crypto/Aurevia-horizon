-- =============================================================================
-- Tests Brique 2 : workflow éditorial, publication, langage, signalements, past_due
-- Requiert 10_security_tests.sql (schéma t, admin cccc…)
-- =============================================================================
\set ON_ERROR_STOP on

reset role;
insert into auth.users (id, email) values ('dddddddd-dddd-4ddd-8ddd-dddddddddddd', 'dana@example.test');
-- Étape 6 : les fonctions payantes (journal, dossiers, alertes) exigent désormais un plan actif en base.
-- Fixture : ce membre est abonné Investor pour la durée des tests ci-dessous.
update public.profiles set subscription_tier = 'investor', subscription_status = 'active' where id = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';

-- Langage prescriptif
do $$ begin
  if not public.contains_prescriptive_language('Rendement garanti sur 5 ans') then raise exception 'ÉCHEC rendement garanti'; end if;
  if not public.contains_prescriptive_language('Titre à acheter maintenant') then raise exception 'ÉCHEC à acheter'; end if;
  if not public.contains_prescriptive_language('Un point d’entrée idéal') then raise exception 'ÉCHEC apostrophe typographique'; end if;
  if not public.contains_prescriptive_language('ACHETEZ vite') then raise exception 'ÉCHEC majuscules'; end if;
  if public.contains_prescriptive_language('Marge opérationnelle de 8 % ; liquidité faible ; acheteurs institutionnels') then
    raise exception 'ÉCHEC faux positif';
  end if;
  raise notice 'OK           détection du langage prescriptif (dont majuscules et apostrophe typographique)';
end $$;

-- ---------------------------------------------------------------------------
-- ADMIN : workflow éditorial
-- ---------------------------------------------------------------------------
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"cccccccc-cccc-4ccc-8ccc-cccccccccccc","role":"authenticated"}', false);

select t.expect_fail($q$insert into public.assets (name, asset_class, market, currency) values ('x','equity','EU','EUR')$q$, 'Admin insère une fiche sans passer par la fonction auditée');
select t.expect_fail($q$update public.assets set name = 'x'$q$, 'Admin modifie une fiche sans passer par la fonction auditée');

create temp table ids (k text primary key, id uuid);
grant all on ids to authenticated;

insert into ids values ('new', public.admin_save_asset(null, '{"name":"Test SA","asset_class":"equity","market":"EU","currency":"EUR"}'));

do $$
declare v uuid := (select id from ids where k = 'new');
begin
  if (select published_status from public.assets where id = v) <> 'draft' then raise exception 'ÉCHEC statut initial'; end if;
  if not exists (select 1 from public.admin_audit_logs where action = 'asset.create' and target_id = v::text) then raise exception 'ÉCHEC audit création'; end if;
  raise notice 'OK           création en brouillon + audit';
end $$;

select t.expect_fail(format($q$select public.admin_set_asset_status(%L, 'published')$q$, (select id from ids where k='new')), 'Transition draft -> published interdite');
select public.admin_set_asset_status((select id from ids where k='new'), 'review', 'relecture');

do $$
declare v uuid := (select id from ids where k = 'new');
begin
  perform public.admin_set_asset_status(v, 'published');
  raise exception 'ÉCHEC : publication sans prérequis acceptée';
exception when others then
  if sqlerrm not like 'AUREVIA_PUBLISH_BLOCKED:%source_url%data_as_of%liquidity_tier%risks_json%' then raise; end if;
  raise notice 'OK (refusé)  publication sans prérequis -> %', sqlerrm;
end $$;

select public.admin_save_asset((select id from ids where k='new'),
  '{"name":"Test SA","asset_class":"equity","market":"EU","currency":"EUR","liquidity_tier":"medium",
    "source_url":"https://example.com/test","data_as_of":"2026-12-01","analysis_horizons":["long"],
    "thesis_summary":"Un point d''entrée idéal","risks_json":[{"title":"Risque de marché"}]}');
select t.expect_fail(format($q$select public.admin_set_asset_status(%L, 'published')$q$, (select id from ids where k='new')), 'Publication avec langage prescriptif');

select public.admin_save_asset((select id from ids where k='new'),
  '{"name":"Test SA","asset_class":"equity","market":"EU","currency":"EUR","liquidity_tier":"medium",
    "source_url":"https://example.com/test","data_as_of":"2026-12-01","analysis_horizons":["long"],
    "thesis_summary":"Société industrielle ; marge de 8 %.","risks_json":[{"title":"Risque de marché"}],
    "invalidation_rule":"Marge < 4 % deux trimestres","invalidation_status":"estimated"}');
select public.admin_set_asset_status((select id from ids where k='new'), 'published', 'ok');

-- Modifier une fiche publiée en cassant un prérequis : refusé ET rien n'est écrit
do $$
declare v uuid := (select id from ids where k = 'new');
begin
  begin
    perform public.admin_save_asset(v, '{"name":"Test SA modifié","asset_class":"equity","market":"EU","currency":"EUR","liquidity_tier":"medium","data_as_of":"2026-12-01","risks_json":[{"title":"r"}]}');
    raise exception 'ÉCHEC : fiche publiée rendue non conforme';
  exception when others then
    if sqlerrm not like 'AUREVIA_PUBLISH_BLOCKED:%source_url%' then raise; end if;
  end;
  if (select name from public.assets where id = v) <> 'Test SA' then raise exception 'ÉCHEC : modification partielle persistée'; end if;
  raise notice 'OK (refusé)  édition d''une fiche publiée qui casse un prérequis (rollback complet)';
end $$;

-- Contraintes de cohérence
select t.expect_fail($q$select public.admin_save_asset(null, '{"name":"x","asset_class":"equity","market":"US","currency":"USD","pea_eligible":true}')$q$, 'PEA hors marché européen');
select t.expect_fail($q$select public.admin_save_asset(null, '{"name":"x","asset_class":"equity","market":"EU","currency":"EUR","liquidity_tier":"very_low"}')$q$, 'Liquidité hors vocabulaire');
select t.expect_fail($q$select public.admin_save_asset(null, '{"name":"x","asset_class":"equity","market":"EU","currency":"EUR","analysis_horizons":["forever"]}')$q$, 'Horizon inconnu');
select t.expect_fail($q$select public.admin_save_asset(null, '{"name":"x","asset_class":"brvm","market":"BRVM","currency":"EUR"}')$q$, 'BRVM hors XOF');
select t.expect_fail($q$select public.admin_save_asset(null, '{"name":"x","asset_class":"equity","market":"EU","currency":"EUR","last_price":"10"}')$q$, 'Cours sans date');
select t.expect_rows($q$select public.admin_save_asset(null, '{"name":"Fusionnée","asset_class":"equity","market":"EU","currency":"EUR","lifecycle_status":"merged"}')$q$, 1, 'Statut de cotation « merged » accepté');

do $$
declare v uuid;
begin
  v := public.admin_save_asset(null, '{"name":"Hôte invalide","asset_class":"equity","market":"EU","currency":"EUR","liquidity_tier":"low","source_url":"https://localhost","data_as_of":"2026-12-01","risks_json":[{"title":"r"}]}');
  if not ('source_url' = any(public.asset_publication_errors(v))) then raise exception 'ÉCHEC hôte sans domaine accepté'; end if;
  v := public.admin_save_asset(null, '{"name":"Futur","asset_class":"equity","market":"EU","currency":"EUR","liquidity_tier":"low","source_url":"https://example.com","data_as_of":"2999-01-01","risks_json":[{"title":"r"}]}');
  if not ('data_as_of_future' = any(public.asset_publication_errors(v))) then raise exception 'ÉCHEC date future acceptée'; end if;
  raise notice 'OK           source sans domaine valide et date future bloquent la publication';
end $$;

select t.expect_fail($q$select public.admin_save_asset(null, '{"name":"x","asset_class":"equity","market":"EU","currency":"EUR","source_url":"http://example.com"}')$q$, 'Source en http (non https)');

-- ---------------------------------------------------------------------------
-- MEMBRE (Dana)
-- ---------------------------------------------------------------------------
select set_config('request.jwt.claims', '{"sub":"dddddddd-dddd-4ddd-8ddd-dddddddddddd","role":"authenticated"}', false);
select t.expect_count($q$select 1 from public.assets where name = 'Test SA'$q$, 1, 'Dana voit la fiche publiée');
select t.expect_count($q$select 1 from public.asset_details d join public.assets a on a.id = d.asset_id where a.name = 'Test SA'$q$, 1, 'Dana voit le dossier complet publié');
select t.expect_count($q$select 1 from public.assets where published_status <> 'published'$q$, 0, 'Dana ne voit aucune fiche non publiée');
select t.expect_fail(format($q$select public.admin_save_asset(%L, '{"name":"pirate","asset_class":"equity","market":"EU","currency":"EUR"}')$q$, (select id from ids where k='new')), 'Dana modifie une fiche');
select t.expect_fail(format($q$select public.admin_set_asset_status(%L, 'archived')$q$, (select id from ids where k='new')), 'Dana archive une fiche');
select t.expect_fail(format($q$select public.asset_publication_errors(%L)$q$, (select id from ids where k='new')), 'Dana lit les contrôles éditoriaux');

-- Signalement depuis la fiche
insert into ids values ('report', null);
select t.expect_rows(format($q$insert into public.anomaly_reports (target_type, target_id, reason, description) values ('asset', %L, 'data_error', 'La marge semble erronée')$q$, (select id from ids where k='new')), 1, 'Dana signale une anomalie sur la fiche');

-- ---------------------------------------------------------------------------
-- ADMIN : traitement des signalements
-- ---------------------------------------------------------------------------
select set_config('request.jwt.claims', '{"sub":"cccccccc-cccc-4ccc-8ccc-cccccccccccc","role":"authenticated"}', false);
update ids set id = (select r.id from public.anomaly_reports r where r.target_id = (select id::text from ids where k='new')) where k = 'report';

select t.expect_fail(format($q$select public.admin_update_report_status(%L, 'resolved')$q$, (select id from ids where k='report')), 'Transition open -> resolved interdite');
select public.admin_update_report_status((select id from ids where k='report'), 'in_review');
select public.admin_update_report_status((select id from ids where k='report'), 'dismissed', 'Donnée vérifiée, correcte');
select t.expect_fail(format($q$select public.admin_update_report_status(%L, 'rejected')$q$, (select id from ids where k='report')), 'Ancien statut « rejected » refusé');

do $$
declare v uuid := (select id from ids where k = 'report');
begin
  if (select resolved_at from public.anomaly_reports where id = v) is null then raise exception 'ÉCHEC resolved_at'; end if;
  if (select count(*) from public.admin_audit_logs where target_type = 'anomaly_report' and target_id = v::text) <> 2 then raise exception 'ÉCHEC audit signalement'; end if;
  raise notice 'OK           open -> in_review -> dismissed avec date de clôture et audit';
end $$;

-- Archivage : la fiche disparaît du catalogue membre
select public.admin_set_asset_status((select id from ids where k='new'), 'archived', 'fin de suivi');
do $$
declare v uuid := (select id from ids where k = 'new');
begin
  if (select count(*) from public.admin_audit_logs where target_type = 'asset' and target_id = v::text) <> 6 then
    raise exception 'ÉCHEC audit fiche : % lignes', (select count(*) from public.admin_audit_logs where target_type = 'asset' and target_id = v::text);
  end if;
  raise notice 'OK           6 lignes d''audit pour la fiche (création, 2 éditions, 3 changements de statut)';
end $$;
select set_config('request.jwt.claims', '{"sub":"dddddddd-dddd-4ddd-8ddd-dddddddddddd","role":"authenticated"}', false);
select t.expect_count($q$select 1 from public.assets where name = 'Test SA'$q$, 0, 'Fiche archivée invisible pour Dana');

-- ---------------------------------------------------------------------------
-- STRIPE : past_due garde l'accès, unpaid / paused / canceled rétrogradent
-- ---------------------------------------------------------------------------
reset role;
set role service_role;
select set_config('request.jwt.claims', '', false);
do $$
declare p text;
begin
  perform public.apply_stripe_subscription('cus_D1', 'sub_D1', 'active', 'investor', 'dddddddd-dddd-4ddd-8ddd-dddddddddddd');
  perform public.apply_stripe_subscription('cus_D1', 'sub_D1', 'past_due', 'investor');
  select role || '/' || subscription_tier || '/' || subscription_status into p from public.profiles where id = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
  if p <> 'subscriber/investor/past_due' then raise exception 'ÉCHEC past_due : %', p; end if;
  perform public.apply_stripe_subscription('cus_D1', 'sub_D1', 'unpaid', 'investor');
  select role || '/' || subscription_tier || '/' || subscription_status into p from public.profiles where id = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
  if p <> 'member/free/unpaid' then raise exception 'ÉCHEC unpaid : %', p; end if;
  perform public.apply_stripe_subscription('cus_D1', 'sub_D1', 'active', 'pro');
  perform public.apply_stripe_subscription('cus_D1', 'sub_D1', 'paused', 'pro');
  select subscription_tier into p from public.profiles where id = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
  if p <> 'free' then raise exception 'ÉCHEC paused : %', p; end if;
  raise notice 'OK           past_due conserve l''accès ; unpaid et paused rétrogradent en free';
end $$;

do $$
declare r record;
begin
  for r in select id, name from public.assets where is_demo and published_status = 'published' loop
    if cardinality(public.asset_publication_errors(r.id)) > 0 then
      raise exception 'ÉCHEC : fiche démo publiée non conforme % -> %', r.name, public.asset_publication_errors(r.id);
    end if;
  end loop;
  raise notice 'OK           toutes les fiches démo publiées respectent les règles de publication';
end $$;

reset role;
\echo '=== Tests Brique 2 : OK ==='

