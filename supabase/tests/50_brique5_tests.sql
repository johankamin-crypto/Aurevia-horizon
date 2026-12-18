-- =============================================================================
-- Tests Brique 5 : traçabilité des compositions, totaux filtrés par devise,
-- signalement depuis l'overlap, fiches démo à composition complète
-- Requiert 10_ … 40_ (schéma t, admin cccc…, Dana dddd…, Bob bbbb…)
-- =============================================================================
\set ON_ERROR_STOP on

-- ---------------------------------------------------------------------------
-- ADMIN : modification des positions => audit « asset.composition_update »
-- ---------------------------------------------------------------------------
reset role;
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"cccccccc-cccc-4ccc-8ccc-cccccccccccc","role":"authenticated"}', false);

create temp table base_payload as
select jsonb_build_object(
  'name', a.name, 'asset_class', a.asset_class, 'market', a.market, 'currency', a.currency, 'pea_eligible', a.pea_eligible,
  'is_demo', a.is_demo, 'lifecycle_status', a.lifecycle_status, 'liquidity_tier', a.liquidity_tier, 'source_url', a.source_url,
  'data_as_of', a.data_as_of, 'analysis_horizons', to_jsonb(a.analysis_horizons),
  'ter_pct', d.ter_pct, 'replication_type', d.replication_type, 'distribution_policy', d.distribution_policy,
  'risks_json', d.risks_json, 'invalidation_status', d.invalidation_status,
  'top_holdings_json', d.top_holdings_json, 'top_holdings_as_of', d.top_holdings_as_of,
  'overlap_benchmarks_json', d.overlap_benchmarks_json) as p
from public.assets a join public.asset_details d on d.asset_id = a.id
where a.id = '00000000-0000-4000-8000-000000000006';
grant select on base_payload to authenticated;

do $$
declare
  v_before int := (select count(*) from public.admin_audit_logs where action = 'asset.composition_update');
  p jsonb := (select p from base_payload);
begin
  -- Enregistrement sans changement de composition : aucune trace « composition »
  perform public.admin_save_asset('00000000-0000-4000-8000-000000000006', p);
  if (select count(*) from public.admin_audit_logs where action = 'asset.composition_update') <> v_before then
    raise exception 'ÉCHEC : audit composition sans changement';
  end if;

  -- Nouvelle composition datée : une trace, attribuée à l'admin, dans la même transaction
  perform public.admin_save_asset('00000000-0000-4000-8000-000000000006',
    p || jsonb_build_object('top_holdings_json', '[{"name":"[DÉMO] Société A","weight_pct":30},{"name":"[DÉMO] Société Z","weight_pct":70}]'::jsonb,
                            'top_holdings_as_of', '2026-12-10'));
  if (select count(*) from public.admin_audit_logs
       where action = 'asset.composition_update' and target_id = '00000000-0000-4000-8000-000000000006'
         and admin_id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'
         and payload_json ->> 'actor' = 'admin'
         and (payload_json ->> 'holdings_count_before')::int = 8
         and (payload_json ->> 'holdings_count_after')::int = 2
         and payload_json ->> 'holdings_as_of_after' = '2026-12-10') <> 1 then
    raise exception 'ÉCHEC audit composition admin';
  end if;
  raise notice 'OK           modification de composition par l''admin : tracée (avant/après), rien si inchangée';
end $$;

select t.expect_fail($q$update public.admin_audit_logs set payload_json = '{}' where action = 'asset.composition_update'$q$, 'Admin modifie une trace de composition');

-- ---------------------------------------------------------------------------
-- SERVEUR (futur connecteur de compositions) : tracé avec l'acteur « système »
-- ---------------------------------------------------------------------------
reset role;
set role service_role;
select set_config('request.jwt.claims', '', false);
update public.asset_details set top_holdings_as_of = date '2026-12-12' where asset_id = '00000000-0000-4000-8000-000000000007';
reset role;
do $$ begin
  if (select count(*) from public.admin_audit_logs
       where action = 'asset.composition_update' and target_id = '00000000-0000-4000-8000-000000000007'
         and admin_id = '00000000-0000-0000-0000-000000000000' and payload_json ->> 'actor' = 'system') <> 1 then
    raise exception 'ÉCHEC audit composition système';
  end if;
  if exists (select 1 from public.admin_audit_logs where action = 'asset.composition_update'
              and target_id in ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000004')) then
    raise exception 'ÉCHEC : le seed a généré des traces';
  end if;
  raise notice 'OK           modification serveur tracée avec l''acteur système ; seed non tracé';
end $$;

-- ---------------------------------------------------------------------------
-- DANA : totaux filtrés, toujours séparés par devise
-- ---------------------------------------------------------------------------
reset role;
-- Étape 6 : les fonctions payantes (journal, dossiers, alertes) exigent désormais un plan actif en base.
-- Fixture : ce membre est abonné Investor pour la durée des tests ci-dessous.
update public.profiles set subscription_tier = 'investor', subscription_status = 'active' where id = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"dddddddd-dddd-4ddd-8ddd-dddddddddddd","role":"authenticated"}', false);
insert into public.investment_journal_entries (asset_id, account_wrapper, horizon, monthly_amount, monthly_currency, investment_day_of_month, is_active) values
  ('00000000-0000-4000-8000-000000000006', 'pea',      'long',   100,  'EUR', 3, true),
  ('00000000-0000-4000-8000-000000000003', 'cto',      'medium', 50,   'USD', 3, true),
  ('00000000-0000-4000-8000-000000000007', 'cto',      'long',   40,   'EUR', 3, true),
  ('00000000-0000-4000-8000-000000000004', 'brvm_sgi', 'long',   1000, 'XOF', 3, true),
  ('00000000-0000-4000-8000-000000000001', 'pea',      'long',   999,  'EUR', 3, false);

do $$
declare
  t text;
begin
  select string_agg(currency || '=' || monthly_total::numeric(16,0) || '/' || annual_total::numeric(16,0) || '#' || active_lines, ' ' order by currency)
    into t from public.my_journal_totals_filtered();
  if t <> 'EUR=140/1680#2 USD=50/600#1 XOF=1000/12000#1' then raise exception 'ÉCHEC totaux sans filtre : %', t; end if;

  select string_agg(currency || '=' || monthly_total::numeric(16,0), ' ' order by currency) into t
    from public.my_journal_totals_filtered(p_wrapper => 'cto');
  if t <> 'EUR=40 USD=50' then raise exception 'ÉCHEC filtre enveloppe : %', t; end if;

  select string_agg(currency || '=' || monthly_total::numeric(16,0), ' ' order by currency) into t
    from public.my_journal_totals_filtered(p_horizon => 'long');
  if t <> 'EUR=140 XOF=1000' then raise exception 'ÉCHEC filtre horizon : %', t; end if;

  select string_agg(currency || '=' || monthly_total::numeric(16,0), ' ' order by currency) into t
    from public.my_journal_totals_filtered(p_currency => 'XOF');
  if t <> 'XOF=1000' then raise exception 'ÉCHEC filtre devise : %', t; end if;

  if exists (select 1 from public.my_journal_totals_filtered(p_wrapper => 'other')) then raise exception 'ÉCHEC filtre vide'; end if;
  raise notice 'OK           totaux filtrés (enveloppe, horizon, devise) : par devise, lignes archivées exclues';
end $$;

-- Signalement depuis le vérificateur d'overlap (cible : l'ETF concerné)
select t.expect_rows($q$insert into public.anomaly_reports (target_type, target_id, reason, description)
  values ('asset', '00000000-0000-4000-8000-000000000006', 'data_error', 'Signalé depuis le vérificateur d''overlap : poids de la Société A à vérifier')$q$, 1,
  'Dana signale une composition depuis l''overlap');
select t.expect_fail($q$insert into public.anomaly_reports (target_type, target_id, reason)
  values ('asset', '00000000-0000-4000-8000-000000000006', 'display_issue')$q$, 'Second signalement ouvert sur le même ETF refusé');

-- Bob : isolation des totaux
select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","role":"authenticated"}', false);
select t.expect_count($q$select 1 from public.my_journal_totals_filtered()$q$, 0, 'Bob ne voit aucun total de Dana');
select t.expect_fail($q$update public.asset_details set top_holdings_json = '[]'$q$, 'Bob modifie une composition');

-- anon : rien
reset role;
set role anon;
select set_config('request.jwt.claims', '', false);
select t.expect_fail($q$select * from public.my_journal_totals_filtered()$q$, 'anon appelle les totaux');

reset role;
\echo '=== Tests Brique 5 : OK ==='

