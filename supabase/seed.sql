-- =============================================================================
-- Aurevia Horizon — Données de DÉMONSTRATION (is_demo = true)
-- Toutes les valeurs ci-dessous sont FICTIVES : noms « [DÉMO] », aucun ISIN réel,
-- sociétés inventées, source https://example.com (domaine réservé à la documentation).
-- Elles servent uniquement à faire fonctionner l'interface. Ne jamais exécuter en production.
-- À appliquer APRÈS toutes les migrations.
-- =============================================================================

insert into public.assets
  (id, isin, ticker, name, asset_class, market, pea_eligible, currency,
   lifecycle_status, liquidity_tier, source_url, data_as_of, published_status, is_demo, analysis_horizons)
values
  ('00000000-0000-4000-8000-000000000001', null, 'DEMO-ETF1', '[DÉMO] ETF Monde éligible PEA',
   'etf_pea', 'EU', true, 'EUR', 'active', 'high', 'https://example.com/demo/etf-monde', date '2026-11-30',
   'published', true, array['long']),
  -- Nouvel ETF « sans historique » : champs chiffrés volontairement vides => « En attente »
  ('00000000-0000-4000-8000-000000000002', null, 'DEMO-ETF2', '[DÉMO] ETF Europe éligible PEA (nouveau)',
   'etf_pea', 'EU', true, 'EUR', 'announced', 'medium', 'https://example.com/demo/etf-europe', date '2026-12-01',
   'published', true, array['long', 'medium']),
  ('00000000-0000-4000-8000-000000000003', null, 'DEMO-US1', '[DÉMO] Action US méconnue',
   'equity', 'US', false, 'USD', 'active', 'low', 'https://example.com/demo/action-us', date '2026-11-15',
   'published', true, array['medium']),
  ('00000000-0000-4000-8000-000000000004', null, 'DEMO-BRVM1', '[DÉMO] Valeur BRVM',
   'brvm', 'BRVM', false, 'XOF', 'active', 'low', 'https://example.com/demo/brvm', date '2026-11-28',
   'published', true, array['long']),
  ('00000000-0000-4000-8000-000000000005', null, 'DEMO-DRAFT', '[DÉMO] Fiche en brouillon (invisible membres)',
   'equity', 'EU', false, 'EUR', 'active', null, null, null, 'draft', true, '{}')
on conflict (id) do nothing;

insert into public.asset_details
  (asset_id, ter_pct, replication_type, distribution_policy, dividend_yield_gross_pct, dividend_yield_net_est_pct,
   withholding_tax_note, thesis_summary, key_metrics_json, risks_json, invalidation_rule, invalidation_status,
   overlap_benchmarks_json, last_price, last_price_as_of, top_holdings_json, top_holdings_as_of)
values
  ('00000000-0000-4000-8000-000000000001', 0.2000, 'physical', 'accumulating', null, null, null,
   'Fiche de démonstration : ETF fictif répliquant un indice mondial fictif.',
   '{}'::jsonb,
   '[{"title":"Risque de marché actions","detail":"La valeur peut baisser fortement en cas de repli des marchés."},{"title":"Risque de change","detail":"Une part des sous-jacents est libellée hors euro."}]'::jsonb,
   null, 'pending',
   '[{"benchmark":"[DÉMO] Indice Monde","overlap_pct":95,"as_of":"2026-11-30"}]'::jsonb,
   null, null,
   '[{"name":"[DÉMO] Société A","weight_pct":4.1},{"name":"[DÉMO] Société B","weight_pct":3.6},{"name":"[DÉMO] Société C","weight_pct":2.9}]'::jsonb,
   date '2026-11-30'),
  ('00000000-0000-4000-8000-000000000002', null, 'synthetic', 'accumulating', null, null, null, null,
   '{}'::jsonb,
   '[{"title":"Historique inexistant","detail":"Fonds récent : aucune donnée de suivi disponible."}]'::jsonb,
   null, 'pending', '[]'::jsonb, null, null, '[]'::jsonb, null),
  ('00000000-0000-4000-8000-000000000003', null, null, null, null, null, null,
   'Fiche de démonstration : société fictive cotée de petite taille.',
   '{"items":[{"label":"Chiffre d''affaires annuel","value":"120","unit":"M USD","status":"verified","as_of":"2026-09-30"},{"label":"Marge opérationnelle","value":"8","unit":"%","status":"estimated"},{"label":"Dette nette / EBITDA","value":"","unit":"x","status":"pending"}]}'::jsonb,
   '[{"title":"Concentration clients","detail":"Une part importante du chiffre d''affaires dépend de peu de clients."},{"title":"Liquidité faible","detail":"Écarts achat/vente possiblement larges."}]'::jsonb,
   'La thèse est invalidée si la marge opérationnelle passe sous 4 % sur deux trimestres consécutifs.', 'estimated',
   '[]'::jsonb, null, null, '[]'::jsonb, null),
  ('00000000-0000-4000-8000-000000000004', null, null, 'distributing', 6.5000, 5.6000,
   'IRVM : estimation indicative non contractuelle, le taux dépend du pays et de la situation de l''investisseur.',
   'Fiche de démonstration : valeur BRVM fictive.',
   '{}'::jsonb,
   '[{"title":"Liquidité faible","detail":"Peu d''échanges quotidiens : exécution partielle possible."},{"title":"Risque de change hors zone UEMOA","detail":"Pour un investisseur en euros, la parité est fixe mais le risque de conversion existe."}]'::jsonb,
   null, 'pending', '[]'::jsonb, 12500.0000, date '2026-11-28', '[]'::jsonb, null),
  ('00000000-0000-4000-8000-000000000005', null, null, null, null, null, null, null,
   '{}'::jsonb, '[]'::jsonb, null, 'pending', '[]'::jsonb, null, null, '[]'::jsonb, null)
on conflict (asset_id) do nothing;

-- -----------------------------------------------------------------------------
-- Brique 5 — compositions de DÉMONSTRATION pour le vérificateur d'overlap
-- Deux ETF fictifs à composition complète (100 %) et datée, pour illustrer le
-- statut « données disponibles » ; l'ETF démo 1 ne publie que 3 positions
-- (statut « partiel ») et l'ETF démo 2 aucune (statut « indisponible »).
-- -----------------------------------------------------------------------------
insert into public.assets
  (id, isin, ticker, name, asset_class, market, pea_eligible, currency,
   lifecycle_status, liquidity_tier, source_url, data_as_of, published_status, is_demo, analysis_horizons)
values
  ('00000000-0000-4000-8000-000000000006', null, 'DEMO-ETF3', '[DÉMO] ETF Grandes valeurs (composition complète)',
   'etf_pea', 'EU', true, 'EUR', 'active', 'high', 'https://example.com/demo/etf-grandes-valeurs', date '2026-11-30',
   'published', true, array['long']),
  ('00000000-0000-4000-8000-000000000007', null, 'DEMO-ETF4', '[DÉMO] ETF Leaders sectoriels (composition complète)',
   'etf_pea', 'EU', true, 'EUR', 'active', 'medium', 'https://example.com/demo/etf-leaders', date '2026-11-30',
   'published', true, array['long', 'medium'])
on conflict (id) do nothing;

insert into public.asset_details
  (asset_id, ter_pct, replication_type, distribution_policy, risks_json, invalidation_status, top_holdings_json, top_holdings_as_of)
values
  ('00000000-0000-4000-8000-000000000006', 0.1500, 'synthetic', 'accumulating',
   '[{"title":"Risque de marché actions"},{"title":"Risque de contrepartie (swap)"}]'::jsonb, 'pending',
   '[{"name":"[DÉMO] Société A","weight_pct":20},{"name":"[DÉMO] Société B","weight_pct":15},{"name":"[DÉMO] Société C","weight_pct":15},{"name":"[DÉMO] Société D","weight_pct":10},{"name":"[DÉMO] Société E","weight_pct":10},{"name":"[DÉMO] Société F","weight_pct":10},{"name":"[DÉMO] Société G","weight_pct":10},{"name":"[DÉMO] Société H","weight_pct":10}]'::jsonb,
   date '2026-11-30'),
  ('00000000-0000-4000-8000-000000000007', 0.2500, 'physical', 'distributing',
   '[{"title":"Risque de marché actions"},{"title":"Concentration sur peu de valeurs"}]'::jsonb, 'pending',
   '[{"name":"[DÉMO] Société A","weight_pct":25},{"name":"[DÉMO] Société B","weight_pct":25},{"name":"[DÉMO] Société I","weight_pct":20},{"name":"[DÉMO] Société J","weight_pct":15},{"name":"[DÉMO] Société K","weight_pct":15}]'::jsonb,
   date '2026-11-30')
on conflict (asset_id) do nothing;
