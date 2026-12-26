\set ON_ERROR_STOP on
begin;
reset role;
-- Synthetic control identities only, rolled back at end of test.
insert into auth.users (id,email) values
 ('b9999999-0000-4000-8000-000000000001','ref-paid@example.test'),
 ('b9999999-0000-4000-8000-000000000002','ref-free@example.test');
update public.profiles set role='admin' where id='b9999999-0000-4000-8000-000000000001';
insert into public.reference_instruments (id,isin,ticker,name,instrument_type,currency,venue_mic,source,market,venues,data_as_of,source_url)
 values
 ('b9999999-1000-4000-8000-000000000001',null,'REFTEST','[TEST] US reference','equity','USD','XNAS','sec','US',array['XNAS'],current_date,'https://www.sec.gov/'),
 ('b9999999-1000-4000-8000-000000000002','ZZ0000000001','CFTEST','[TEST] distinct ISIN','etf','EUR','XPAR','esma_firds','EU',array['XPAR'],current_date,'https://www.esma.europa.eu/'),
 ('b9999999-1000-4000-8000-000000000003','ZZ0000000003',null,'[TEST] editorial reference','etf','EUR','XPAR','esma_firds','EU',array['XPAR'],current_date,'https://www.esma.europa.eu/');
insert into public.assets(id,isin,ticker,name,asset_class,market,currency,published_status,is_demo)
 values
 ('b9999999-2000-4000-8000-000000000002','ZZ0000000002','CFTEST','[TEST] other asset','etf_pea','EU','EUR','published',false),
 ('b9999999-2000-4000-8000-000000000003','ZZ0000000003',null,'[TEST] existing dossier','etf_pea','EU','EUR','published',false);

set local role authenticated;
select set_config('request.jwt.claims','{"sub":"b9999999-0000-4000-8000-000000000002","role":"authenticated"}',true);
do $$ begin
  if not exists (select 1 from public.reference_instruments where id='b9999999-1000-4000-8000-000000000001') then
    raise exception 'Free identity invisible';
  end if;
  begin
    perform public.reference_journal_asset('b9999999-1000-4000-8000-000000000001');
    raise exception 'Free materialization allowed';
  exception when insufficient_privilege then null;
  end;
end $$;

select set_config('request.jwt.claims','{"sub":"b9999999-0000-4000-8000-000000000001","role":"authenticated"}',true);
do $$
declare first uuid; second uuid;
begin
  first:=public.reference_journal_asset('b9999999-1000-4000-8000-000000000001');
  second:=public.reference_journal_asset('b9999999-1000-4000-8000-000000000001');
  if first is distinct from second then raise exception 'Ticker identity not idempotent'; end if;
  if (select count(*) from public.assets where market='US' and ticker='REFTEST') <> 1 then raise exception 'Duplicate materialized ticker'; end if;
  if public.reference_journal_asset('b9999999-1000-4000-8000-000000000003') <> 'b9999999-2000-4000-8000-000000000003'::uuid then raise exception 'Editorial identity not preserved'; end if;
  begin
    perform public.reference_journal_asset('b9999999-1000-4000-8000-000000000002');
    raise exception 'Different ISIN merged';
  exception when check_violation then null;
  end;
  if exists (select 1 from public.assets where isin='ZZ0000000001') then raise exception 'Conflicting reference inserted'; end if;
  raise notice 'GARBA reference identity checks passed';
end $$;

reset role;
do $$ begin
  begin
    insert into public.asset_details (asset_id, top_holdings_json)
      values ('b9999999-2000-4000-8000-000000000003','[{"name":"[TEST] A","weight_pct":5,"isin":"ZZ0000000004"},{"name":"[TEST] A copy","weight_pct":5,"isin":"ZZ0000000004"}]');
    raise exception 'Duplicate holding accepted';
  exception when check_violation then
    if sqlerrm <> 'AUREVIA_DUPLICATE_HOLDINGS' then raise; end if;
  end;
  insert into public.asset_details (asset_id, top_holdings_json)
      values ('b9999999-2000-4000-8000-000000000003','[{"name":"[TEST] A","weight_pct":5,"isin":"ZZ0000000004"},{"name":"[TEST] A","weight_pct":5,"isin":"ZZ0000000005"}]');
  raise notice 'GARBA separate share classes preserved';
end $$;
rollback;
