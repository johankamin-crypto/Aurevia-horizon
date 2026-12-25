-- =============================================================================
-- Aurevia Horizon — Migration 010 — Référentiel : actions américaines (SEC)
-- =============================================================================
-- Ne modifie aucune des migrations 001 à 007 ni leurs politiques RLS.
--   1. public.reference_instruments accepte le marché 'US' et la source 'sec'
--      (liste officielle des sociétés cotées au Nasdaq et au NYSE, sans ISIN :
--      repérées par leur symbole, cotation en dollars).
--   2. public.reference_journal_asset(id) crée, pour une action américaine,
--      une ligne « equity » sur le marché US en USD.
-- =============================================================================

alter table public.reference_instruments drop constraint reference_instruments_market_check;
alter table public.reference_instruments
  add constraint reference_instruments_market_check check (market in ('EU', 'BRVM', 'US'));
alter table public.reference_instruments drop constraint reference_instruments_source_check;
alter table public.reference_instruments
  add constraint reference_instruments_source_check check (source in ('esma_firds', 'brvm', 'sec'));
alter table public.reference_instruments
  add constraint reference_instruments_us_chk check (market <> 'US' or (currency = 'USD' and ticker is not null));

create or replace function public.reference_journal_asset(p_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ref      public.reference_instruments%rowtype;
  v_id       uuid;
  v_status   text;
  v_currency text;
begin
  if (select auth.uid()) is null or not public.has_paid_access() then
    raise exception 'AUREVIA_FORBIDDEN' using errcode = '42501';
  end if;

  select * into v_ref from public.reference_instruments where id = p_id and is_active;
  if not found then
    raise exception 'AUREVIA_NOT_FOUND' using errcode = 'P0002';
  end if;

  -- FIRDS donne la devise du FONDS : sur les places de la zone euro, la cotation se fait en euros.
  v_currency := case
    when v_ref.market = 'BRVM' then 'XOF'
    when v_ref.market = 'US' then 'USD'
    when v_ref.venue_mic in ('XPAR', 'XAMS', 'XBRU', 'XLIS', 'XMIL', 'ETLX', 'XETA', 'ETFP', 'XMAD', 'XWBO', 'XHEL') then 'EUR'
    when v_ref.currency in ('EUR', 'USD') then v_ref.currency
  end;
  if v_currency is null then
    raise exception 'AUREVIA_CURRENCY_UNSUPPORTED' using errcode = '23514';
  end if;

  -- Une fiche existe déjà (rédigée ou créée plus tôt) : on la réutilise si elle est publiée
  if v_ref.isin is not null then
    select id, published_status into v_id, v_status from public.assets where isin = v_ref.isin;
  else
    select id, published_status into v_id, v_status
      from public.assets
     where market = v_ref.market and ticker = v_ref.ticker
     order by (published_status = 'published') desc, (origin = 'editorial') desc
     limit 1;
  end if;
  if v_id is not null then
    if v_status = 'published' then
      return v_id;
    end if;
    raise exception 'AUREVIA_ASSET_UNAVAILABLE' using errcode = '23514';
  end if;

  insert into public.assets (isin, ticker, name, asset_class, market, pea_eligible, currency,
                             lifecycle_status, source_url, data_as_of, published_status,
                             is_demo, origin)
  values (v_ref.isin,
          v_ref.ticker,
          left(v_ref.name, 200),
          case v_ref.market when 'BRVM' then 'brvm' when 'US' then 'equity' else 'etf_pea' end,
          v_ref.market,
          v_ref.market = 'EU' and v_ref.pea_eligible,
          v_currency,
          'active',
          coalesce(v_ref.source_url, 'https://registers.esma.europa.eu/publication/searchRegister?core=esma_registers_firds'),
          v_ref.data_as_of,
          'published',
          false,
          'reference')
  on conflict (isin) do nothing
  returning id into v_id;

  if v_id is null then
    select id into v_id from public.assets where isin = v_ref.isin and published_status = 'published';
    if v_id is null then
      raise exception 'AUREVIA_ASSET_UNAVAILABLE' using errcode = '23514';
    end if;
  end if;
  return v_id;
end;
$$;

revoke all on function public.reference_journal_asset(uuid) from public, anon;
grant execute on function public.reference_journal_asset(uuid) to authenticated;
