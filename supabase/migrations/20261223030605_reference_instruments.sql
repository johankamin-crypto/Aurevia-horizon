-- =============================================================================
-- Aurevia Horizon — Migration 008 — Référentiel officiel des ETF (ESMA FIRDS)
-- =============================================================================
-- Ajoute, sans rien modifier des migrations 001 à 007 ni de leurs politiques RLS :
--   1. public.reference_instruments : liste brute des ETF admis à la négociation,
--      issue du registre public ESMA FIRDS. Aucune analyse, aucun cours.
--      Lecture : tout membre connecté. Écriture : import serveur uniquement
--      (postgres / service_role), aucune politique d'écriture pour les membres.
--   2. public.assets.origin : 'editorial' (fiche rédigée et relue, défaut)
--      ou 'reference' (ligne minimale créée depuis le référentiel pour le journal).
--   3. public.reference_journal_asset(isin) : « Ajouter au journal ». Réservé à
--      l'accès payant (même règle que le journal), crée au besoin la ligne
--      minimale dans public.assets et renvoie son identifiant.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- 1. Référentiel
-- ---------------------------------------------------------------------------
create table public.reference_instruments (
  isin            text primary key check (isin ~ '^[A-Z]{2}[A-Z0-9]{9}[0-9]$'),
  name            text not null check (char_length(name) between 1 and 350),
  short_name      text check (short_name is null or char_length(short_name) <= 120),
  instrument_type text not null default 'etf' check (instrument_type in ('etf')),
  cfi_code        text check (cfi_code is null or cfi_code ~ '^[A-Z]{6}$'),
  currency        text not null check (currency ~ '^[A-Z]{3}$'),
  venue_mic       text not null check (venue_mic ~ '^[A-Z0-9]{4}$'),
  issuer_lei      text check (issuer_lei is null or issuer_lei ~ '^[A-Z0-9]{20}$'),
  first_trade_date date,
  source          text not null default 'esma_firds' check (source in ('esma_firds')),
  source_file     text,
  data_as_of      date not null,
  is_active       boolean not null default true,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

comment on table public.reference_instruments is
  'Référentiel brut des ETF (registre public ESMA FIRDS). Information, jamais une sélection ni une recommandation.';

create index reference_instruments_name_idx on public.reference_instruments (lower(name));
create index reference_instruments_venue_idx on public.reference_instruments (venue_mic, is_active);

create trigger reference_instruments_updated_at
  before update on public.reference_instruments
  for each row execute function public.set_updated_at();

alter table public.reference_instruments enable row level security;

create policy reference_instruments_read
  on public.reference_instruments for select
  to authenticated
  using (true);

revoke all on public.reference_instruments from anon;
grant select on public.reference_instruments to authenticated;

-- ---------------------------------------------------------------------------
-- 2. Origine des lignes de public.assets
-- ---------------------------------------------------------------------------
alter table public.assets
  add column origin text not null default 'editorial'
  check (origin in ('editorial', 'reference'));

create index assets_origin_idx on public.assets (origin, published_status);

-- ---------------------------------------------------------------------------
-- 3. « Ajouter au journal » depuis le référentiel
-- ---------------------------------------------------------------------------
create or replace function public.reference_journal_asset(p_isin text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ref    public.reference_instruments%rowtype;
  v_id     uuid;
  v_status text;
  v_currency text;
begin
  if (select auth.uid()) is null or not public.has_paid_access() then
    raise exception 'AUREVIA_FORBIDDEN' using errcode = '42501';
  end if;

  select * into v_ref
    from public.reference_instruments
   where isin = upper(trim(p_isin)) and is_active;
  if not found then
    raise exception 'AUREVIA_NOT_FOUND' using errcode = 'P0002';
  end if;

  -- FIRDS donne la devise du FONDS, pas celle de cotation. Les ETF cotés sur une place
  -- Euronext de la zone euro se traitent en euros : la ligne du journal est donc en EUR.
  -- Ailleurs, seules les devises acceptées par le journal (EUR, USD) sont reprises.
  v_currency := case
    when v_ref.venue_mic in ('XPAR', 'XAMS', 'XBRU', 'XLIS', 'XMIL', 'ETLX') then 'EUR'
    when v_ref.currency in ('EUR', 'USD') then v_ref.currency
  end;
  if v_currency is null then
    raise exception 'AUREVIA_CURRENCY_UNSUPPORTED' using errcode = '23514';
  end if;

  select id, published_status into v_id, v_status from public.assets where isin = v_ref.isin;
  if found then
    -- Une fiche rédigée existe : on la réutilise si elle est publiée, sans jamais révéler un brouillon
    if v_status = 'published' then
      return v_id;
    end if;
    raise exception 'AUREVIA_ASSET_UNAVAILABLE' using errcode = '23514';
  end if;

  insert into public.assets (isin, name, asset_class, market, pea_eligible, currency,
                             lifecycle_status, source_url, data_as_of, published_status,
                             is_demo, origin)
  values (v_ref.isin,
          left(v_ref.name, 200),
          'etf_pea',            -- libellé « ETF » ; l'éligibilité PEA reste à false (non fournie par FIRDS)
          'EU',
          false,
          v_currency,
          'active',
          'https://registers.esma.europa.eu/publication/searchRegister?core=esma_registers_firds',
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

revoke all on function public.reference_journal_asset(text) from public, anon;
grant execute on function public.reference_journal_asset(text) to authenticated;
