-- =============================================================================
-- Aurévia Horizon — Brique 2 — Catalogue, fiches 2 niveaux, workflow éditorial
-- Les 10 tables et leurs politiques RLS sont conservées ; cette migration :
--   * aligne les vocabulaires (statut de cotation, liquidité, statuts de signalement) ;
--   * ajoute les colonnes nécessaires aux fiches (horizons d'analyse, cours, top positions) ;
--   * fait passer TOUTE écriture admin sur les fiches par des fonctions qui
--     contrôlent la publication et écrivent l'audit dans la même transaction.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- 1. assets : vocabulaires et nouvelles colonnes
-- ---------------------------------------------------------------------------
alter table public.assets drop constraint assets_lifecycle_status_check;
update public.assets set lifecycle_status = 'announced' where lifecycle_status = 'new';
alter table public.assets
  add constraint assets_lifecycle_status_check
  check (lifecycle_status in ('announced', 'active', 'suspended', 'merged', 'delisted'));

alter table public.assets drop constraint assets_liquidity_tier_check;
update public.assets set liquidity_tier = 'low' where liquidity_tier = 'very_low';
alter table public.assets
  add constraint assets_liquidity_tier_check
  check (liquidity_tier in ('low', 'medium', 'high'));

-- Horizons d'analyse éditoriaux de la fiche (filtre du catalogue ; pas une recommandation)
alter table public.assets
  add column analysis_horizons text[] not null default '{}'
  constraint assets_analysis_horizons_chk
  check (analysis_horizons <@ array['long', 'medium', 'short']::text[]);

alter table public.assets
  add constraint assets_pea_market_chk check (not pea_eligible or market = 'EU');

create index assets_catalog_idx on public.assets (published_status, market, asset_class, liquidity_tier, name);
create index assets_horizons_gin on public.assets using gin (analysis_horizons);

-- ---------------------------------------------------------------------------
-- 2. asset_details : cours (BRVM et autres) et top positions datées (ETF)
-- ---------------------------------------------------------------------------
alter table public.asset_details
  add column last_price         numeric(18, 4) check (last_price is null or last_price > 0),
  add column last_price_as_of   date,
  add column top_holdings_json  jsonb not null default '[]'::jsonb check (jsonb_typeof(top_holdings_json) = 'array'),
  add column top_holdings_as_of date,
  add constraint asset_details_price_date_chk check ((last_price is null) = (last_price_as_of is null));

-- ---------------------------------------------------------------------------
-- 3. anomaly_reports : open -> in_review -> resolved / dismissed
-- ---------------------------------------------------------------------------
alter table public.anomaly_reports drop constraint anomaly_reports_status_check;
alter table public.anomaly_reports drop constraint reports_resolution_chk;
update public.anomaly_reports set status = 'dismissed' where status = 'rejected';
alter table public.anomaly_reports
  add constraint anomaly_reports_status_check check (status in ('open', 'in_review', 'resolved', 'dismissed')),
  add constraint reports_resolution_chk check ((status in ('resolved', 'dismissed')) = (resolved_at is not null));

-- ---------------------------------------------------------------------------
-- 4. Contrôle du langage prescriptif (source de vérité, miroir TS : src/lib/domain/compliance.ts)
-- ---------------------------------------------------------------------------
create or replace function public.contains_prescriptive_language(p_text text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select coalesce(lower(p_text), '') ~ any (array[
    '(à|a) acheter',
    '\machetez\M', '\mvendez\M', '\mrenforcez\M',
    'il faut (acheter|vendre|investir|renforcer)',
    'point d.entr(é|e)e (id(é|e)al|parfait)',
    'rendements? garantis?', 'gains? garantis?', 'performances? garanties?', 'profits? garantis?',
    'sans (aucun )?risque',
    'opportunit(é|e)s? (à|a) saisir',
    '(ne )?(ratez|manquez) pas',
    '(à|a) ne pas (rater|manquer)',
    'recommandation d.achat', 'conseil d.achat', 'signal d.achat',
    'meilleur moment pour (acheter|investir)',
    'strong buy', 'buy now', 'must buy'
  ]::text[]);
$$;

-- ---------------------------------------------------------------------------
-- 5. Conditions de publication (liste de codes ; vide = publiable)
-- ---------------------------------------------------------------------------
create or replace function public.asset_publication_errors(p_asset_id uuid)
returns text[]
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_a public.assets%rowtype;
  v_d public.asset_details%rowtype;
  v_errors text[] := '{}';
  v_corpus text;
begin
  -- NB : dans une fonction SECURITY DEFINER, current_user = propriétaire ; on lit donc
  -- le rôle de session (SET ROLE posé par PostgREST) pour autoriser le backend.
  if not public.is_admin() and coalesce(current_setting('role', true), '') <> 'service_role' then
    raise exception 'AUREVIA_FORBIDDEN' using errcode = '42501';
  end if;

  select * into v_a from public.assets where id = p_asset_id;
  if not found then
    raise exception 'AUREVIA_NOT_FOUND' using errcode = 'P0002';
  end if;
  select * into v_d from public.asset_details where asset_id = p_asset_id;

  if v_a.source_url is null or v_a.source_url !~ '^https://[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+(:[0-9]{2,5})?(/[^[:space:]]*)?$' then
    v_errors := array_append(v_errors, 'source_url');
  end if;
  if v_a.data_as_of is null then
    v_errors := array_append(v_errors, 'data_as_of');
  elsif v_a.data_as_of > current_date then
    v_errors := array_append(v_errors, 'data_as_of_future');
  end if;
  if v_a.liquidity_tier is null then
    v_errors := array_append(v_errors, 'liquidity_tier');
  end if;
  if v_d.asset_id is null or jsonb_array_length(v_d.risks_json) = 0 then
    v_errors := array_append(v_errors, 'risks_json');
  end if;

  v_corpus := concat_ws(' ', v_a.name, v_d.thesis_summary, v_d.invalidation_rule, v_d.withholding_tax_note,
                        v_d.risks_json::text, v_d.key_metrics_json::text,
                        v_d.top_holdings_json::text, v_d.overlap_benchmarks_json::text);
  if public.contains_prescriptive_language(v_corpus) then
    v_errors := array_append(v_errors, 'prescriptive_language');
  end if;

  return v_errors;
end;
$$;

-- ---------------------------------------------------------------------------
-- 6. Création / édition d'une fiche (+ détails) + audit, en une transaction
-- ---------------------------------------------------------------------------
create or replace function public.admin_save_asset(p_asset_id uuid, p_data jsonb)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id     uuid;
  v_old    public.assets%rowtype;
  v_action text;
  v_errors text[];
  v_horizons text[] := coalesce(array(select jsonb_array_elements_text(coalesce(p_data -> 'analysis_horizons', '[]'::jsonb))), '{}');
begin
  if not public.is_admin() then
    raise exception 'AUREVIA_FORBIDDEN' using errcode = '42501';
  end if;
  if jsonb_typeof(p_data) is distinct from 'object' then
    raise exception 'Données invalides' using errcode = '22023';
  end if;

  if p_asset_id is null then
    insert into public.assets (isin, ticker, name, asset_class, market, pea_eligible, currency,
                               lifecycle_status, liquidity_tier, source_url, data_as_of,
                               analysis_horizons, is_demo, published_status)
    values (nullif(p_data ->> 'isin', ''), nullif(p_data ->> 'ticker', ''), p_data ->> 'name',
            p_data ->> 'asset_class', p_data ->> 'market', coalesce((p_data ->> 'pea_eligible')::boolean, false),
            p_data ->> 'currency', coalesce(nullif(p_data ->> 'lifecycle_status', ''), 'active'),
            nullif(p_data ->> 'liquidity_tier', ''), nullif(p_data ->> 'source_url', ''),
            nullif(p_data ->> 'data_as_of', '')::date, v_horizons,
            coalesce((p_data ->> 'is_demo')::boolean, false), 'draft')
    returning id into v_id;
    v_action := 'asset.create';
  else
    select * into v_old from public.assets where id = p_asset_id for update;
    if not found then
      raise exception 'AUREVIA_NOT_FOUND' using errcode = 'P0002';
    end if;
    update public.assets
       set isin = nullif(p_data ->> 'isin', ''),
           ticker = nullif(p_data ->> 'ticker', ''),
           name = p_data ->> 'name',
           asset_class = p_data ->> 'asset_class',
           market = p_data ->> 'market',
           pea_eligible = coalesce((p_data ->> 'pea_eligible')::boolean, false),
           currency = p_data ->> 'currency',
           lifecycle_status = coalesce(nullif(p_data ->> 'lifecycle_status', ''), lifecycle_status),
           liquidity_tier = nullif(p_data ->> 'liquidity_tier', ''),
           source_url = nullif(p_data ->> 'source_url', ''),
           data_as_of = nullif(p_data ->> 'data_as_of', '')::date,
           analysis_horizons = v_horizons,
           is_demo = coalesce((p_data ->> 'is_demo')::boolean, false)
     where id = p_asset_id;
    v_id := p_asset_id;
    v_action := 'asset.update';
  end if;

  insert into public.asset_details (
    asset_id, ter_pct, replication_type, distribution_policy,
    dividend_yield_gross_pct, dividend_yield_net_est_pct, withholding_tax_note,
    thesis_summary, key_metrics_json, risks_json, invalidation_rule, invalidation_status,
    overlap_benchmarks_json, last_price, last_price_as_of, top_holdings_json, top_holdings_as_of)
  values (
    v_id,
    nullif(p_data ->> 'ter_pct', '')::numeric,
    nullif(p_data ->> 'replication_type', ''),
    nullif(p_data ->> 'distribution_policy', ''),
    nullif(p_data ->> 'dividend_yield_gross_pct', '')::numeric,
    nullif(p_data ->> 'dividend_yield_net_est_pct', '')::numeric,
    nullif(p_data ->> 'withholding_tax_note', ''),
    nullif(p_data ->> 'thesis_summary', ''),
    coalesce(p_data -> 'key_metrics_json', '{}'::jsonb),
    coalesce(p_data -> 'risks_json', '[]'::jsonb),
    nullif(p_data ->> 'invalidation_rule', ''),
    coalesce(nullif(p_data ->> 'invalidation_status', ''), 'pending'),
    coalesce(p_data -> 'overlap_benchmarks_json', '[]'::jsonb),
    nullif(p_data ->> 'last_price', '')::numeric,
    nullif(p_data ->> 'last_price_as_of', '')::date,
    coalesce(p_data -> 'top_holdings_json', '[]'::jsonb),
    nullif(p_data ->> 'top_holdings_as_of', '')::date)
  on conflict (asset_id) do update set
    ter_pct = excluded.ter_pct,
    replication_type = excluded.replication_type,
    distribution_policy = excluded.distribution_policy,
    dividend_yield_gross_pct = excluded.dividend_yield_gross_pct,
    dividend_yield_net_est_pct = excluded.dividend_yield_net_est_pct,
    withholding_tax_note = excluded.withholding_tax_note,
    thesis_summary = excluded.thesis_summary,
    key_metrics_json = excluded.key_metrics_json,
    risks_json = excluded.risks_json,
    invalidation_rule = excluded.invalidation_rule,
    invalidation_status = excluded.invalidation_status,
    overlap_benchmarks_json = excluded.overlap_benchmarks_json,
    last_price = excluded.last_price,
    last_price_as_of = excluded.last_price_as_of,
    top_holdings_json = excluded.top_holdings_json,
    top_holdings_as_of = excluded.top_holdings_as_of;

  -- Une fiche publiée doit rester conforme après modification
  if v_old.published_status = 'published' then
    v_errors := public.asset_publication_errors(v_id);
    if cardinality(v_errors) > 0 then
      raise exception 'AUREVIA_PUBLISH_BLOCKED:%', array_to_string(v_errors, ',') using errcode = '23514';
    end if;
  end if;

  insert into public.admin_audit_logs (admin_id, action, target_type, target_id, payload_json)
  values ((select auth.uid()), v_action, 'asset', v_id::text,
          jsonb_build_object(
            'status', coalesce(v_old.published_status, 'draft'),
            'fields', (select coalesce(jsonb_agg(k order by k), '[]'::jsonb) from jsonb_object_keys(p_data) k)));

  return v_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- 7. Changement de statut éditorial + contrôles + audit
--    draft -> review -> published -> archived (+ retours : review->draft,
--    published->review pour correction, archived->draft pour réouverture)
-- ---------------------------------------------------------------------------
create or replace function public.admin_set_asset_status(p_asset_id uuid, p_status text, p_note text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old    text;
  v_errors text[];
begin
  if not public.is_admin() then
    raise exception 'AUREVIA_FORBIDDEN' using errcode = '42501';
  end if;

  select published_status into v_old from public.assets where id = p_asset_id for update;
  if not found then
    raise exception 'AUREVIA_NOT_FOUND' using errcode = 'P0002';
  end if;

  if not ((v_old, p_status) in (('draft', 'review'), ('review', 'draft'), ('review', 'published'),
                                ('published', 'archived'), ('published', 'review'), ('archived', 'draft'))) then
    raise exception 'AUREVIA_INVALID_TRANSITION:%->%', v_old, p_status using errcode = '22023';
  end if;

  if p_status = 'published' then
    v_errors := public.asset_publication_errors(p_asset_id);
    if cardinality(v_errors) > 0 then
      raise exception 'AUREVIA_PUBLISH_BLOCKED:%', array_to_string(v_errors, ',') using errcode = '23514';
    end if;
  end if;

  update public.assets set published_status = p_status where id = p_asset_id;

  insert into public.admin_audit_logs (admin_id, action, target_type, target_id, payload_json)
  values ((select auth.uid()), 'asset.status_change', 'asset', p_asset_id::text,
          jsonb_build_object('from', v_old, 'to', p_status, 'note', left(p_note, 500)));
end;
$$;

-- ---------------------------------------------------------------------------
-- 8. Signalements : transitions contrôlées + audit (remplace la version Brique 1)
-- ---------------------------------------------------------------------------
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

  select status into v_old from public.anomaly_reports where id = p_report_id for update;
  if not found then
    raise exception 'AUREVIA_NOT_FOUND' using errcode = 'P0002';
  end if;

  if not ((v_old, p_status) in (('open', 'in_review'), ('open', 'dismissed'),
                                ('in_review', 'resolved'), ('in_review', 'dismissed'), ('in_review', 'open'),
                                ('resolved', 'open'), ('dismissed', 'open'))) then
    raise exception 'AUREVIA_INVALID_TRANSITION:%->%', v_old, p_status using errcode = '22023';
  end if;

  update public.anomaly_reports
     set status = p_status,
         resolved_at = case when p_status in ('resolved', 'dismissed') then now() else null end
   where id = p_report_id;

  insert into public.admin_audit_logs (admin_id, action, target_type, target_id, payload_json)
  values ((select auth.uid()), 'report.status_change', 'anomaly_report', p_report_id::text,
          jsonb_build_object('from', v_old, 'to', p_status, 'note', left(p_note, 500)));
end;
$$;

-- ---------------------------------------------------------------------------
-- 9. Privilèges : plus d'écriture directe sur les fiches côté client.
--    Les politiques RLS admin sont conservées, mais l'écriture passe
--    obligatoirement par admin_save_asset / admin_set_asset_status (audit garanti).
-- ---------------------------------------------------------------------------
revoke insert, update, delete on public.assets, public.asset_details from authenticated;

revoke execute on function
  public.contains_prescriptive_language(text),
  public.asset_publication_errors(uuid),
  public.admin_save_asset(uuid, jsonb),
  public.admin_set_asset_status(uuid, text, text)
from public, anon, authenticated;

grant execute on function
  public.contains_prescriptive_language(text),
  public.asset_publication_errors(uuid),
  public.admin_save_asset(uuid, jsonb),
  public.admin_set_asset_status(uuid, text, text)
to authenticated;

grant execute on function
  public.contains_prescriptive_language(text),
  public.asset_publication_errors(uuid)
to service_role;
