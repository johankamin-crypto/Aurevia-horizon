-- =============================================================================
-- Aurevia Horizon — Migration 009 — Référentiel étendu (zone euro, BRVM) et PEA
-- =============================================================================
-- Ne modifie aucune des migrations 001 à 007 ni leurs politiques RLS.
--   1. public.reference_instruments devient multi-marchés :
--      identifiant technique (id), ISIN facultatif (les sociétés de la BRVM sont
--      repérées par leur symbole), symbole, marché (EU / BRVM), type (etf / equity),
--      liste des places de cotation, éligibilité PEA vérifiée par un administrateur.
--   2. public.admin_set_reference_pea(id, valeur) : marquage PEA par un admin,
--      reporté sur la ligne du journal déjà créée, et tracé dans le journal d'audit.
--   3. public.reference_journal_asset(id) remplace la version par ISIN (migration 008).
-- =============================================================================

-- ---------------------------------------------------------------------------
-- 1. Table multi-marchés
-- ---------------------------------------------------------------------------
alter table public.reference_instruments add column id uuid not null default gen_random_uuid();
alter table public.reference_instruments drop constraint reference_instruments_pkey;
alter table public.reference_instruments add primary key (id);
alter table public.reference_instruments alter column isin drop not null;
create unique index reference_instruments_isin_key on public.reference_instruments (isin) where isin is not null;

alter table public.reference_instruments
  add column ticker  text check (ticker is null or ticker ~ '^[A-Z0-9.]{1,12}$'),
  add column market  text not null default 'EU' check (market in ('EU', 'BRVM')),
  add column venues  text[] not null default '{}',
  add column source_url text check (source_url is null or source_url ~ '^https://'),
  add column pea_eligible boolean not null default false,
  add column pea_verified_at timestamptz;

create unique index reference_instruments_market_ticker_key
  on public.reference_instruments (market, ticker) where ticker is not null;

alter table public.reference_instruments drop constraint reference_instruments_instrument_type_check;
alter table public.reference_instruments
  add constraint reference_instruments_instrument_type_check check (instrument_type in ('etf', 'equity'));
alter table public.reference_instruments drop constraint reference_instruments_source_check;
alter table public.reference_instruments
  add constraint reference_instruments_source_check check (source in ('esma_firds', 'brvm'));

alter table public.reference_instruments
  add constraint reference_instruments_identity_chk check (isin is not null or ticker is not null),
  add constraint reference_instruments_brvm_chk check (market <> 'BRVM' or (currency = 'XOF' and ticker is not null)),
  add constraint reference_instruments_pea_chk check (not pea_eligible or market = 'EU');

update public.reference_instruments set venues = array[venue_mic] where venues = '{}';

create index reference_instruments_market_idx on public.reference_instruments (market, is_active, lower(name));

-- ---------------------------------------------------------------------------
-- 2. Marquage PEA par un administrateur (+ audit, même transaction)
-- ---------------------------------------------------------------------------
create or replace function public.admin_set_reference_pea(p_id uuid, p_value boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ref public.reference_instruments%rowtype;
begin
  if not public.is_admin() then
    raise exception 'AUREVIA_FORBIDDEN' using errcode = '42501';
  end if;
  select * into v_ref from public.reference_instruments where id = p_id for update;
  if not found then
    raise exception 'AUREVIA_NOT_FOUND' using errcode = 'P0002';
  end if;
  if p_value and v_ref.market <> 'EU' then
    raise exception 'AUREVIA_PEA_INELIGIBLE' using errcode = '23514';
  end if;

  update public.reference_instruments
     set pea_eligible = p_value,
         pea_verified_at = case when p_value then now() else null end
   where id = p_id;

  -- Ligne minimale déjà créée pour le journal : même valeur (les fiches rédigées ne sont pas touchées)
  if v_ref.isin is not null then
    update public.assets set pea_eligible = p_value
     where isin = v_ref.isin and origin = 'reference';
  end if;

  perform public.log_admin_action('reference.pea_change', 'reference_instrument', p_id::text,
    jsonb_build_object('isin', v_ref.isin, 'from', v_ref.pea_eligible, 'to', p_value));
end;
$$;

revoke all on function public.admin_set_reference_pea(uuid, boolean) from public, anon;
grant execute on function public.admin_set_reference_pea(uuid, boolean) to authenticated;

-- ---------------------------------------------------------------------------
-- 3. « Ajouter au journal » par identifiant (zone euro et BRVM)
-- ---------------------------------------------------------------------------
drop function if exists public.reference_journal_asset(text);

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
          case when v_ref.market = 'BRVM' then 'brvm' else 'etf_pea' end,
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
