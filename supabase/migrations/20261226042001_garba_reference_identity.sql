-- V3 catalogue: concurrent reference materialization is idempotent on either
-- unique ISIN or (market,ticker). No existing row is deleted or reassigned.
-- A conflicting known ISIN or demo/draft row is never silently merged.
create or replace function public.reference_journal_asset(p_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ref public.reference_instruments%rowtype;
  v_asset public.assets%rowtype;
  v_id uuid;
  v_currency text;
begin
  if (select auth.uid()) is null or not public.has_paid_access() then
    raise exception 'AUREVIA_FORBIDDEN' using errcode = '42501';
  end if;
  select * into v_ref from public.reference_instruments where id = p_id and is_active for update;
  if not found then
    raise exception 'AUREVIA_NOT_FOUND' using errcode = 'P0002';
  end if;

  v_currency := case
    when v_ref.market = 'BRVM' then 'XOF'
    when v_ref.market = 'US' then 'USD'
    when v_ref.venue_mic in ('XPAR','XAMS','XBRU','XLIS','XMIL','ETLX','XETA','ETFP','XMAD','XWBO','XHEL') then 'EUR'
    when v_ref.currency in ('EUR','USD') then v_ref.currency
  end;
  if v_currency is null then
    raise exception 'AUREVIA_CURRENCY_UNSUPPORTED' using errcode = '23514';
  end if;

  -- Resolve by the official identity only. No fallback from a known ISIN to
  -- a ticker with a different known ISIN; ticker reuse requires human review.
  select * into v_asset from public.assets
    where market = v_ref.market and
      ((v_ref.isin is not null and isin = v_ref.isin)
       or (v_ref.isin is null and ticker = v_ref.ticker));
  if found then
    if v_asset.published_status = 'published' and not v_asset.is_demo then
      return v_asset.id;
    end if;
    raise exception 'AUREVIA_ASSET_UNAVAILABLE' using errcode = '23514';
  end if;

  insert into public.assets (isin, ticker, name, asset_class, market, pea_eligible, currency,
                             lifecycle_status, source_url, data_as_of, published_status,
                             is_demo, origin)
  values (
    v_ref.isin, v_ref.ticker, left(v_ref.name, 200),
    case when v_ref.market = 'BRVM' then 'brvm' when v_ref.instrument_type = 'etf' then 'etf_pea' else 'equity' end,
    v_ref.market, v_ref.market = 'EU' and v_ref.pea_eligible and v_ref.pea_verified_at is not null, v_currency,
    'active',
    coalesce(v_ref.source_url, case v_ref.market when 'BRVM' then 'https://www.brvm.org/fr/cours-actions/0' when 'US' then 'https://www.sec.gov/edgar/search/' else 'https://registers.esma.europa.eu/publication/searchRegister?core=esma_registers_firds' end),
    v_ref.data_as_of, 'published', false, 'reference'
  )
  -- Covers both uniqueness constraints. Other workflows may insert an asset
  -- concurrently; a conflict is resolved only by matching the same identity.
  on conflict do nothing returning id into v_id;

  if v_id is not null then return v_id; end if;
  select * into v_asset from public.assets
    where market = v_ref.market and
      ((v_ref.isin is not null and isin = v_ref.isin)
       or (v_ref.isin is null and ticker = v_ref.ticker));
  if found and v_asset.published_status = 'published' and not v_asset.is_demo then
    return v_asset.id;
  end if;
  raise exception 'AUREVIA_ASSET_UNAVAILABLE' using errcode = '23514';
end;
$$;

revoke all on function public.reference_journal_asset(uuid) from public, anon;
grant execute on function public.reference_journal_asset(uuid) to authenticated;

-- Reject repeated identities in newly supplied holdings; historical data are
-- left intact, displayed once with a verification warning. Raw source remains
-- available for human review, never blindly adding ambiguous weights.
create or replace function public.reject_duplicate_asset_holdings()
returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and new.top_holdings_json is not distinct from old.top_holdings_json then
    return new;
  end if;
  if jsonb_typeof(new.top_holdings_json) = 'array' and exists (
    select 1
      from jsonb_array_elements(new.top_holdings_json) h
     where jsonb_typeof(h) = 'object'
     group by case
       when nullif(btrim(h->>'isin'),'') is not null then 'isin:' || upper(btrim(h->>'isin'))
       else 'name:' || lower(regexp_replace(btrim(coalesce(h->>'name','')), '[[:space:][:punct:]]+', ' ', 'g'))
     end
    having count(*) > 1
  ) then
    raise exception 'AUREVIA_DUPLICATE_HOLDINGS' using errcode = '23514';
  end if;
  return new;
end;
$$;
revoke all on function public.reject_duplicate_asset_holdings() from public, anon, authenticated;
create trigger reject_duplicate_asset_holdings before insert or update of top_holdings_json on public.asset_details
for each row execute function public.reject_duplicate_asset_holdings();
