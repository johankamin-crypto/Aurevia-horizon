-- Additive portfolio tracking. Never mutates the planned-investment journal.
-- One portfolio per currency; no FX conversion and no inferred market data.
create table public.tracked_portfolios (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 80),
  wrapper text not null check (wrapper in ('pea','cto','brvm','other')),
  currency text not null check (currency in ('EUR','USD','XOF')),
  created_at timestamptz not null default clock_timestamp(),
  unique(id, owner_id),
  check (wrapper <> 'pea' or currency = 'EUR'),
  check (wrapper <> 'brvm' or currency = 'XOF')
);
create index tracked_portfolios_owner_idx on public.tracked_portfolios(owner_id,created_at,id);

create table public.portfolio_transactions (
  id uuid primary key,
  portfolio_id uuid not null,
  owner_id uuid not null,
  ordinal integer not null check (ordinal > 0),
  occurred_on date not null,
  kind text not null check (kind in ('deposit','withdrawal','buy','sell','dividend','fee')),
  reference_id uuid references public.reference_instruments(id) on delete restrict,
  quantity numeric(18,8),
  unit_price numeric(18,8),
  amount numeric(18,8),
  fee numeric(18,8) not null default 0,
  created_at timestamptz not null default clock_timestamp(),
  foreign key (portfolio_id,owner_id) references public.tracked_portfolios(id,owner_id) on delete cascade,
  unique(portfolio_id,ordinal),
  check (quantity is null or (quantity > 0 and quantity <= 1000000000)),
  check (unit_price is null or (unit_price > 0 and unit_price <= 1000000000)),
  check (amount is null or (amount > 0 and amount <= 1000000000)),
  check (fee >= 0 and fee <= 1000000000),
  check (case
    when kind in ('buy','sell') then reference_id is not null and quantity is not null and unit_price is not null
      and amount is null and round(quantity*unit_price,8) between 0.00000001 and 1000000000
      and (kind <> 'sell' or fee <= round(quantity*unit_price,8))
    when kind='dividend' then reference_id is not null and quantity is null and unit_price is null and amount is not null and fee<=amount
    else reference_id is null and quantity is null and unit_price is null and amount is not null and fee=0
  end)
);
create index portfolio_transactions_ref_idx on public.portfolio_transactions(portfolio_id,reference_id) where reference_id is not null;

create table public.portfolio_manual_quotes (
  portfolio_id uuid not null,
  owner_id uuid not null,
  reference_id uuid not null references public.reference_instruments(id) on delete restrict,
  price numeric(18,8) not null check (price > 0 and price <= 1000000000),
  quoted_on date not null,
  source_label text not null check (char_length(btrim(source_label)) between 2 and 200),
  recorded_at timestamptz not null default clock_timestamp(),
  primary key(portfolio_id,reference_id),
  foreign key(portfolio_id,owner_id) references public.tracked_portfolios(id,owner_id) on delete cascade
);

alter table public.tracked_portfolios enable row level security;
alter table public.portfolio_transactions enable row level security;
alter table public.portfolio_manual_quotes enable row level security;
revoke all on public.tracked_portfolios,public.portfolio_transactions,public.portfolio_manual_quotes from public,anon,authenticated,service_role;
grant select on public.tracked_portfolios,public.portfolio_transactions,public.portfolio_manual_quotes to authenticated;
create policy tracked_portfolios_read on public.tracked_portfolios for select to authenticated using (owner_id=(select auth.uid()));
create policy portfolio_transactions_read on public.portfolio_transactions for select to authenticated using (owner_id=(select auth.uid()));
create policy portfolio_manual_quotes_read on public.portfolio_manual_quotes for select to authenticated using (owner_id=(select auth.uid()));

-- Internal calculation and access helpers; direct execution not granted.
create function public.portfolio_quote_currency_v1(p_reference uuid) returns text
language sql stable security invoker set search_path='' as $$
  select case when market='US' then 'USD' when market='BRVM' then 'XOF'
    when venue_mic in ('XPAR','XAMS','XBRU','XLIS','XMIL','ETLX','XETA','ETFP','XMAD','XWBO','XHEL') then 'EUR'
    when currency in ('EUR','USD') then currency else null end
  from public.reference_instruments where id=p_reference
$$;
revoke all on function public.portfolio_quote_currency_v1(uuid) from public,anon,authenticated,service_role;

create function public.portfolio_cash_delta_v1(p_kind text,p_qty numeric,p_price numeric,p_amount numeric,p_fee numeric)
returns numeric language sql immutable security invoker set search_path='' as $$
  select case
    when p_kind='buy' then -round(p_qty*p_price,8)-p_fee
    when p_kind='sell' then round(p_qty*p_price,8)-p_fee
    when p_kind='dividend' then p_amount-p_fee
    when p_kind='deposit' then p_amount
    when p_kind in ('withdrawal','fee') then -p_amount
    else null end
$$;
revoke all on function public.portfolio_cash_delta_v1(text,numeric,numeric,numeric,numeric) from public,anon,authenticated,service_role;

-- Per-owner transaction lock serializes creations/deletions and prevents quota races.
-- Downgraded members keep all portfolios readable and can continue their oldest only.
create function public.portfolio_require_write_v1(p_portfolio uuid) returns public.tracked_portfolios
language plpgsql security definer set search_path='' as $$
declare v_uid uuid:=(select auth.uid()); v_portfolio public.tracked_portfolios%rowtype;
begin
  if v_uid is null then raise exception 'PORTFOLIO_FORBIDDEN' using errcode='42501'; end if;
  perform pg_advisory_xact_lock(hashtextextended(v_uid::text,26042000));
  select * into v_portfolio from public.tracked_portfolios where id=p_portfolio and owner_id=v_uid for update;
  if not found then raise exception 'PORTFOLIO_FORBIDDEN' using errcode='42501'; end if;
  if not public.has_paid_access() and v_portfolio.id<>(select id from public.tracked_portfolios where owner_id=v_uid order by created_at,id limit 1) then
    raise exception 'PORTFOLIO_PLAN_LIMIT' using errcode='42501';
  end if;
  return v_portfolio;
end $$;
revoke all on function public.portfolio_require_write_v1(uuid) from public,anon,authenticated,service_role;

create function public.portfolio_create_v1(p_id uuid,p_name text,p_wrapper text,p_currency text)
returns uuid language plpgsql security definer set search_path='' as $$
declare v_uid uuid:=(select auth.uid()); v_existing public.tracked_portfolios%rowtype;
  v_limit integer;
begin
  if v_uid is null then raise exception 'PORTFOLIO_FORBIDDEN' using errcode='42501'; end if;
  perform pg_advisory_xact_lock(hashtextextended(v_uid::text,26042000));
  select * into v_existing from public.tracked_portfolios where id=p_id;
  if found then
    if v_existing.owner_id<>v_uid or v_existing.name is distinct from btrim(p_name)
      or v_existing.wrapper is distinct from p_wrapper or v_existing.currency is distinct from p_currency then
      raise exception 'PORTFOLIO_DUPLICATE_ID';
    end if;
    return v_existing.id;
  end if;
  v_limit:=case when public.has_paid_access() then 20 else 1 end;
  if (select count(*) from public.tracked_portfolios where owner_id=v_uid)>=v_limit then
    raise exception 'PORTFOLIO_PLAN_LIMIT' using errcode='42501';
  end if;
  insert into public.tracked_portfolios(id,owner_id,name,wrapper,currency)
    values(p_id,v_uid,btrim(p_name),p_wrapper,p_currency);
  return p_id;
end $$;

create function public.portfolio_record_v1(p_id uuid,p_portfolio uuid,p_occurred_on date,p_kind text,p_reference uuid,p_quantity numeric,p_unit_price numeric,p_amount numeric,p_fee numeric)
returns uuid language plpgsql security definer set search_path='' as $$
declare v_portfolio public.tracked_portfolios%rowtype; v_existing public.portfolio_transactions%rowtype;
  v_cash numeric; v_shares numeric; v_ordinal integer; v_last_date date; v_delta numeric;
begin
  v_portfolio:=public.portfolio_require_write_v1(p_portfolio);
  if p_id is null or p_occurred_on is null or p_occurred_on>current_date or p_occurred_on<'1900-01-01'::date
    or p_kind is null or p_kind not in ('deposit','withdrawal','buy','sell','dividend','fee')
    or p_fee is null or p_fee<0 or p_fee>1000000000 or p_fee<>round(p_fee,8)
    or (p_quantity is not null and (p_quantity<=0 or p_quantity>1000000000 or p_quantity<>round(p_quantity,8)))
    or (p_unit_price is not null and (p_unit_price<=0 or p_unit_price>1000000000 or p_unit_price<>round(p_unit_price,8)))
    or (p_amount is not null and (p_amount<=0 or p_amount>1000000000 or p_amount<>round(p_amount,8))) then
    raise exception 'PORTFOLIO_INVALID';
  end if;
  select * into v_existing from public.portfolio_transactions where id=p_id;
  if found then
    if v_existing.portfolio_id<>p_portfolio or v_existing.owner_id<>v_portfolio.owner_id
       or row(v_existing.occurred_on,v_existing.kind,v_existing.reference_id,v_existing.quantity,v_existing.unit_price,v_existing.amount,v_existing.fee)
          is distinct from row(p_occurred_on,p_kind,p_reference,p_quantity,p_unit_price,p_amount,p_fee) then
      raise exception 'PORTFOLIO_DUPLICATE_ID';
    end if;
    return p_id;
  end if;
  if p_kind in ('buy','sell') then
    if p_reference is null or p_quantity is null or p_unit_price is null or p_amount is not null then raise exception 'PORTFOLIO_INVALID'; end if;
    if p_kind='buy' and not exists(select 1 from public.reference_instruments where id=p_reference and is_active) then
      raise exception 'PORTFOLIO_INSTRUMENT_UNAVAILABLE';
    end if;
  elsif p_kind='dividend' then
    if p_reference is null or p_quantity is not null or p_unit_price is not null or p_amount is null then raise exception 'PORTFOLIO_INVALID'; end if;
  elsif p_reference is not null or p_quantity is not null or p_unit_price is not null or p_amount is null or p_fee<>0 then
    raise exception 'PORTFOLIO_INVALID';
  end if;
  if p_reference is not null and public.portfolio_quote_currency_v1(p_reference) is distinct from v_portfolio.currency then
    raise exception 'PORTFOLIO_CURRENCY_MISMATCH';
  end if;
  if p_reference is not null and v_portfolio.wrapper='brvm' and not exists(select 1 from public.reference_instruments where id=p_reference and market='BRVM') then
    raise exception 'PORTFOLIO_CURRENCY_MISMATCH';
  end if;
  select coalesce(max(ordinal),0),max(occurred_on),coalesce(sum(public.portfolio_cash_delta_v1(kind,quantity,unit_price,amount,fee)),0)
    into v_ordinal,v_last_date,v_cash from public.portfolio_transactions where portfolio_id=p_portfolio;
  if v_ordinal >= (case when public.has_paid_access() then 1500 else 300 end) then raise exception 'PORTFOLIO_TRANSACTION_LIMIT'; end if;
  if v_last_date is not null and p_occurred_on<v_last_date then raise exception 'PORTFOLIO_ORDER'; end if;
  if p_kind='sell' then
    select coalesce(sum(case when kind='buy' then quantity when kind='sell' then -quantity else 0 end),0)
      into v_shares from public.portfolio_transactions where portfolio_id=p_portfolio and reference_id=p_reference;
    if p_quantity>v_shares then raise exception 'PORTFOLIO_OVERSELL'; end if;
  elsif p_kind='dividend' and not exists(select 1 from public.portfolio_transactions where portfolio_id=p_portfolio and reference_id=p_reference and kind='buy') then
    raise exception 'PORTFOLIO_INSTRUMENT_UNAVAILABLE';
  end if;
  v_delta:=public.portfolio_cash_delta_v1(p_kind,p_quantity,p_unit_price,p_amount,p_fee);
  if v_delta is null or v_cash+v_delta<0 then raise exception 'PORTFOLIO_CASH'; end if;
  insert into public.portfolio_transactions(id,portfolio_id,owner_id,ordinal,occurred_on,kind,reference_id,quantity,unit_price,amount,fee)
    values(p_id,p_portfolio,v_portfolio.owner_id,v_ordinal+1,p_occurred_on,p_kind,p_reference,p_quantity,p_unit_price,p_amount,p_fee);
  return p_id;
end $$;

create function public.portfolio_set_quote_v1(p_portfolio uuid,p_reference uuid,p_price numeric,p_date date,p_source text)
returns void language plpgsql security definer set search_path='' as $$
declare v_portfolio public.tracked_portfolios%rowtype;
begin
  v_portfolio:=public.portfolio_require_write_v1(p_portfolio);
  if p_price is null or p_price<=0 or p_price>1000000000 or p_price<>round(p_price,8)
     or p_date is null or p_date>current_date or p_date<'1900-01-01'::date
     or p_source is null or char_length(btrim(p_source)) not between 2 and 200 then raise exception 'PORTFOLIO_INVALID'; end if;
  if public.portfolio_quote_currency_v1(p_reference) is distinct from v_portfolio.currency then raise exception 'PORTFOLIO_CURRENCY_MISMATCH'; end if;
  if not exists(select 1 from public.portfolio_transactions where portfolio_id=p_portfolio and reference_id=p_reference and kind='buy') then
    raise exception 'PORTFOLIO_INSTRUMENT_UNAVAILABLE';
  end if;
  if exists(select 1 from public.portfolio_manual_quotes where portfolio_id=p_portfolio and reference_id=p_reference and quoted_on>p_date) then
    raise exception 'PORTFOLIO_QUOTE_OLDER';
  end if;
  insert into public.portfolio_manual_quotes(portfolio_id,owner_id,reference_id,price,quoted_on,source_label)
    values(p_portfolio,v_portfolio.owner_id,p_reference,p_price,p_date,btrim(p_source))
  on conflict(portfolio_id,reference_id) do update set price=excluded.price,quoted_on=excluded.quoted_on,source_label=excluded.source_label,recorded_at=clock_timestamp();
end $$;

-- Removing only the last operation cannot make historical cash/share balances invalid.
-- This is an explicit user correction, not a financial transaction.
create function public.portfolio_delete_latest_v1(p_portfolio uuid,p_id uuid) returns void
language plpgsql security definer set search_path='' as $$
declare v_portfolio public.tracked_portfolios%rowtype;
begin
  v_portfolio:=public.portfolio_require_write_v1(p_portfolio);
  if p_id is distinct from (select id from public.portfolio_transactions where portfolio_id=p_portfolio order by ordinal desc limit 1) then
    raise exception 'PORTFOLIO_ORDER';
  end if;
  delete from public.portfolio_transactions where portfolio_id=p_portfolio and id=p_id;
  delete from public.portfolio_manual_quotes q where q.portfolio_id=p_portfolio
    and not exists(select 1 from public.portfolio_transactions t where t.portfolio_id=q.portfolio_id and t.reference_id=q.reference_id and t.kind='buy');
end $$;

-- Owner deletion remains available regardless of the billing plan.
create function public.portfolio_delete_v1(p_portfolio uuid) returns void
language plpgsql security definer set search_path='' as $$
declare v_uid uuid:=(select auth.uid());
begin
  if v_uid is null then raise exception 'PORTFOLIO_FORBIDDEN' using errcode='42501'; end if;
  perform pg_advisory_xact_lock(hashtextextended(v_uid::text,26042000));
  delete from public.tracked_portfolios where id=p_portfolio and owner_id=v_uid;
  if not found then raise exception 'PORTFOLIO_FORBIDDEN' using errcode='42501'; end if;
end $$;

-- Atomic import of up to 100 standardized CSV operations: the same lock, identity,
-- chronology, holdings and cash guards apply to every row. Any bad row rolls back the batch.
create function public.portfolio_import_v1(p_portfolio uuid,p_rows jsonb) returns integer
language plpgsql security definer set search_path='' as $$
declare v_portfolio public.tracked_portfolios%rowtype;
  v_row jsonb; v_count integer:=0;
begin
  v_portfolio:=public.portfolio_require_write_v1(p_portfolio);
  if p_rows is null or jsonb_typeof(p_rows)<>'array' then raise exception 'PORTFOLIO_INVALID'; end if;
  if jsonb_array_length(p_rows) not between 1 and 100 then raise exception 'PORTFOLIO_TRANSACTION_LIMIT'; end if;
  for v_row in select value from jsonb_array_elements(p_rows) loop
    if jsonb_typeof(v_row)<>'object' or v_row->>'currency' is distinct from v_portfolio.currency then raise exception 'PORTFOLIO_CURRENCY_MISMATCH'; end if;
    perform public.portfolio_record_v1(
      (v_row->>'id')::uuid,p_portfolio,(v_row->>'date')::date,v_row->>'kind',
      (v_row->>'reference_id')::uuid,(v_row->>'quantity')::numeric,(v_row->>'unit_price')::numeric,
      (v_row->>'amount')::numeric,(v_row->>'fee')::numeric);
    v_count:=v_count+1;
  end loop;
  return v_count;
end $$;
revoke all on function public.portfolio_import_v1(uuid,jsonb) from public,anon,authenticated,service_role;
grant execute on function public.portfolio_import_v1(uuid,jsonb) to authenticated;

-- Summary computed server-side in SQL; amount strings preserve decimal precision across HTTP.
-- Invoker RLS, no private-market data shared via the public Redis cache. Values are null if
-- ANY open position lacks a quote. Stale quotes are never disguised as current/live.
create function public.portfolio_summary_v1()
returns table(id uuid,name text,wrapper text,currency text,created_at timestamptz,editable boolean,cash text,
              contributions text,withdrawals text,known_total text,total_value text,gain text,
              open_positions bigint,missing_quotes bigint,stale_quotes bigint,oldest_quote date)
language sql stable security invoker set search_path='' as $$
  with own as (
    select p.*,row_number() over(order by p.created_at,p.id) as pos from public.tracked_portfolios p where p.owner_id=(select auth.uid())
  ), cash as (
    select t.portfolio_id,coalesce(sum(case when t.kind='buy' then -round(t.quantity*t.unit_price,8)-t.fee
      when t.kind='sell' then round(t.quantity*t.unit_price,8)-t.fee when t.kind='dividend' then t.amount-t.fee
      when t.kind='deposit' then t.amount else -t.amount end),0) as balance,
      coalesce(sum(t.amount) filter(where t.kind='deposit'),0) as deposits,
      coalesce(sum(t.amount) filter(where t.kind='withdrawal'),0) as withdrawals
    from public.portfolio_transactions t join own p on p.id=t.portfolio_id group by t.portfolio_id
  ), holdings as (
    select t.portfolio_id,t.reference_id,sum(case when t.kind='buy' then t.quantity else -t.quantity end) as shares
    from public.portfolio_transactions t join own p on p.id=t.portfolio_id
    where t.kind in ('buy','sell') group by t.portfolio_id,t.reference_id
    having sum(case when t.kind='buy' then t.quantity else -t.quantity end)>0
  ), marks as (
    select h.portfolio_id,count(*) as positions,count(*) filter(where q.price is null) as missing,
      count(*) filter(where q.quoted_on<current_date-7) as stale,min(q.quoted_on) as oldest,
      coalesce(sum(round(h.shares*q.price,8)),0) as securities
    from holdings h left join public.portfolio_manual_quotes q on q.portfolio_id=h.portfolio_id and q.reference_id=h.reference_id
    group by h.portfolio_id
  )
  select p.id,p.name,p.wrapper,p.currency,p.created_at,((select public.has_paid_access()) or p.pos=1),
    coalesce(c.balance,0)::text,coalesce(c.deposits,0)::text,coalesce(c.withdrawals,0)::text,
    (coalesce(c.balance,0)+coalesce(m.securities,0))::text,
    case when coalesce(m.missing,0)=0 then (coalesce(c.balance,0)+coalesce(m.securities,0))::text else null end,
    case when coalesce(m.missing,0)=0 then (coalesce(c.balance,0)+coalesce(m.securities,0)+coalesce(c.withdrawals,0)-coalesce(c.deposits,0))::text else null end,
    coalesce(m.positions,0),coalesce(m.missing,0),coalesce(m.stale,0),m.oldest
  from own p left join cash c on c.portfolio_id=p.id left join marks m on m.portfolio_id=p.id
  order by p.created_at,p.id;
$$;

-- Bounded read of the owner's operations, with all monetary values serialized as strings.
-- No public cache, no profile ids and no privileged data path.
create function public.portfolio_detail_v1(p_portfolio uuid) returns jsonb
language sql stable security invoker set search_path='' as $$
  select jsonb_build_object(
    'transactions',coalesce((
      select jsonb_agg(jsonb_build_object(
        'id',t.id,'ordinal',t.ordinal,'occurred_on',t.occurred_on,'kind',t.kind,
        'reference_id',t.reference_id,'quantity',t.quantity::text,'unit_price',t.unit_price::text,'amount',t.amount::text,'fee',t.fee::text,
        'instrument',case when r.id is null then null else jsonb_build_object('id',r.id,'name',r.name,'ticker',r.ticker,'isin',r.isin,'market',r.market) end
      ) order by t.ordinal)
      from public.portfolio_transactions t left join public.reference_instruments r on r.id=t.reference_id
      where t.portfolio_id=p.id
    ),'[]'::jsonb),
    'quotes',coalesce((
      select jsonb_agg(jsonb_build_object('reference_id',q.reference_id,'price',q.price::text,'quoted_on',q.quoted_on,'source_label',q.source_label) order by q.reference_id)
      from public.portfolio_manual_quotes q where q.portfolio_id=p.id
    ),'[]'::jsonb)
  )
  from public.tracked_portfolios p where p.id=p_portfolio and p.owner_id=(select auth.uid())
$$;
revoke all on function public.portfolio_detail_v1(uuid) from public,anon,authenticated,service_role;
grant execute on function public.portfolio_detail_v1(uuid) to authenticated;

revoke all on function public.portfolio_create_v1(uuid,text,text,text),
  public.portfolio_record_v1(uuid,uuid,date,text,uuid,numeric,numeric,numeric,numeric),
  public.portfolio_set_quote_v1(uuid,uuid,numeric,date,text),public.portfolio_delete_latest_v1(uuid,uuid),
  public.portfolio_delete_v1(uuid),public.portfolio_summary_v1()
  from public,anon,authenticated,service_role;
grant execute on function public.portfolio_create_v1(uuid,text,text,text),
  public.portfolio_record_v1(uuid,uuid,date,text,uuid,numeric,numeric,numeric,numeric),
  public.portfolio_set_quote_v1(uuid,uuid,numeric,date,text),public.portfolio_delete_latest_v1(uuid,uuid),
  public.portfolio_delete_v1(uuid),public.portfolio_summary_v1() to authenticated;
