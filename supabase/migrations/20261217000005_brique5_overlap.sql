-- =============================================================================
-- Aurevia Horizon — Brique 5 — Overlap ETF, filtres avancés, traçabilité
-- Aucune nouvelle table, aucune politique RLS modifiée.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- 1. Traçabilité des données de composition (append-only)
--    Toute modification des positions (top_holdings_json / top_holdings_as_of)
--    ou des repères d'overlap (overlap_benchmarks_json) écrit une ligne d'audit
--    dans la MÊME transaction que la modification.
--    * via l'admin (admin_save_asset) : admin_id = l'admin connecté ;
--    * via le serveur (futur connecteur de compositions) : acteur « système »
--      (UUID nul), pour qu'aucune modification ne reste sans trace.
--    Les insertions initiales sans utilisateur (seed, migrations) ne sont pas tracées.
-- ---------------------------------------------------------------------------
create or replace function public.asset_details_audit_composition()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := (select auth.uid());
begin
  if tg_op = 'INSERT' then
    if v_actor is null
       or (jsonb_array_length(new.top_holdings_json) = 0
           and jsonb_array_length(new.overlap_benchmarks_json) = 0
           and new.top_holdings_as_of is null) then
      return null;
    end if;
  elsif new.top_holdings_json is not distinct from old.top_holdings_json
    and new.top_holdings_as_of is not distinct from old.top_holdings_as_of
    and new.overlap_benchmarks_json is not distinct from old.overlap_benchmarks_json then
    return null;
  end if;

  insert into public.admin_audit_logs (admin_id, action, target_type, target_id, payload_json)
  values (
    coalesce(v_actor, '00000000-0000-0000-0000-000000000000'::uuid),
    'asset.composition_update',
    'asset',
    new.asset_id::text,
    jsonb_build_object(
      'actor', case when v_actor is null then 'system' else 'admin' end,
      'holdings_count_before', case when tg_op = 'UPDATE' then jsonb_array_length(old.top_holdings_json) end,
      'holdings_count_after', jsonb_array_length(new.top_holdings_json),
      'holdings_as_of_before', case when tg_op = 'UPDATE' then old.top_holdings_as_of end,
      'holdings_as_of_after', new.top_holdings_as_of,
      'overlap_refs_before', case when tg_op = 'UPDATE' then jsonb_array_length(old.overlap_benchmarks_json) end,
      'overlap_refs_after', jsonb_array_length(new.overlap_benchmarks_json)));
  return null;
end;
$$;

create trigger asset_details_audit_composition_trg
  after insert or update on public.asset_details
  for each row execute function public.asset_details_audit_composition();

-- ---------------------------------------------------------------------------
-- 2. Totaux du journal filtrés (toujours par devise, lignes actives uniquement)
--    SECURITY INVOKER : la RLS user_id = auth.uid() s'applique.
-- ---------------------------------------------------------------------------
create or replace function public.my_journal_totals_filtered(
  p_wrapper  text default null,
  p_horizon  text default null,
  p_currency text default null
)
returns table (currency text, monthly_total numeric, annual_total numeric, active_lines bigint)
language sql
stable
security invoker
set search_path = ''
as $$
  select e.monthly_currency,
         sum(e.monthly_amount),
         sum(e.monthly_amount) * 12,
         count(*)
    from public.investment_journal_entries e
   where e.user_id = (select auth.uid())
     and e.is_active
     and (p_wrapper is null or e.account_wrapper = p_wrapper)
     and (p_horizon is null or e.horizon = p_horizon)
     and (p_currency is null or e.monthly_currency = p_currency)
   group by e.monthly_currency
   order by e.monthly_currency;
$$;

create index journal_filters_idx on public.investment_journal_entries (user_id, account_wrapper, horizon, monthly_currency);

-- ---------------------------------------------------------------------------
-- 3. Filtres avancés du catalogue (réplication, distribution, fraîcheur)
-- ---------------------------------------------------------------------------
create index assets_data_as_of_idx on public.assets (published_status, data_as_of);
create index asset_details_replication_idx on public.asset_details (replication_type, distribution_policy);

-- ---------------------------------------------------------------------------
-- 4. Privilèges
-- ---------------------------------------------------------------------------
revoke execute on function
  public.asset_details_audit_composition(),
  public.my_journal_totals_filtered(text, text, text)
from public, anon, authenticated;

grant execute on function public.my_journal_totals_filtered(text, text, text) to authenticated;
grant execute on function public.asset_details_audit_composition() to authenticated, service_role;
