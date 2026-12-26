\set ON_ERROR_STOP on
begin;
reset role;
select set_config('request.jwt.claims','',true);
insert into auth.users(id,email) values
 ('a7260000-0000-4000-8000-000000000001','portfolio-free@example.test'),
 ('a7260000-0000-4000-8000-000000000002','portfolio-other@example.test');
insert into public.reference_instruments(id,isin,name,instrument_type,currency,venue_mic,source,data_as_of,market,ticker,venues,source_url)
 values
 ('a7260000-0000-4000-8000-000000000011','FR1234567890','PORTFOLIO TEST EUR','etf','USD','XPAR','esma_firds',current_date,'EU','TESTPORT',array['XPAR'],'https://example.test/eu'),
 ('a7260000-0000-4000-8000-000000000012',null,'PORTFOLIO TEST US','equity','USD','XNAS','sec',current_date,'US','TESTPORT',array['XNAS'],'https://example.test/us');
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"a7260000-0000-4000-8000-000000000001","role":"authenticated"}',true);
select public.portfolio_create_v1('a7260000-0000-4000-8000-000000000021','Test EUR','cto','EUR');
-- Idempotent same payload; duplicate creation rejected, as is second free portfolio.
select public.portfolio_create_v1('a7260000-0000-4000-8000-000000000021','Test EUR','cto','EUR');
select t.expect_fail($q$select public.portfolio_create_v1('a7260000-0000-4000-8000-000000000021','Different','cto','EUR')$q$,'Portfolio create idempotence exact payload');
select t.expect_fail($q$select public.portfolio_create_v1('a7260000-0000-4000-8000-000000000022','Second','cto','USD')$q$,'Free quota 1');
select t.expect_fail($q$insert into public.tracked_portfolios(owner_id,name,wrapper,currency) values(auth.uid(),'direct','cto','USD')$q$,'Direct creation denied');
select t.expect_fail($q$update public.tracked_portfolios set currency='USD'$q$,'Direct currency mutation denied');
select t.expect_fail($q$delete from public.tracked_portfolios$q$,'Direct deletion denied');
select t.expect_fail($q$select public.portfolio_require_write_v1('a7260000-0000-4000-8000-000000000021')$q$,'Internal helper inaccessible');
select public.portfolio_record_v1('a7260000-0000-4000-8000-000000000031','a7260000-0000-4000-8000-000000000021',current_date-10,'deposit',null,null,null,1000,0);
select public.portfolio_record_v1('a7260000-0000-4000-8000-000000000031','a7260000-0000-4000-8000-000000000021',current_date-10,'deposit',null,null,null,1000,0);
select public.portfolio_record_v1('a7260000-0000-4000-8000-000000000032','a7260000-0000-4000-8000-000000000021',current_date-9,'buy','a7260000-0000-4000-8000-000000000011',10,50,null,5);
select public.portfolio_record_v1('a7260000-0000-4000-8000-000000000033','a7260000-0000-4000-8000-000000000021',current_date-8,'buy','a7260000-0000-4000-8000-000000000011',5,80,null,1);
select public.portfolio_record_v1('a7260000-0000-4000-8000-000000000034','a7260000-0000-4000-8000-000000000021',current_date-7,'sell','a7260000-0000-4000-8000-000000000011',4,100,null,2);
select public.portfolio_record_v1('a7260000-0000-4000-8000-000000000035','a7260000-0000-4000-8000-000000000021',current_date-6,'dividend','a7260000-0000-4000-8000-000000000011',null,null,20,2);
select public.portfolio_record_v1('a7260000-0000-4000-8000-000000000036','a7260000-0000-4000-8000-000000000021',current_date-5,'fee',null,null,null,10,0);
select public.portfolio_record_v1('a7260000-0000-4000-8000-000000000037','a7260000-0000-4000-8000-000000000021',current_date-4,'withdrawal',null,null,null,100,0);
do $$ declare x record; begin
 select * into x from public.portfolio_summary_v1();
 if x.cash::numeric<>400 or x.contributions::numeric<>1000 or x.withdrawals::numeric<>100 or x.total_value is not null or x.gain is not null or x.missing_quotes<>1 or x.known_total::numeric<>400 then
   raise exception 'Missing quote not preserved: %',x;
 end if;
 if jsonb_array_length(public.portfolio_detail_v1(x.id)->'transactions')<>7 then raise exception 'Duplicate transaction or missing detail'; end if;
end $$;
select public.portfolio_set_quote_v1('a7260000-0000-4000-8000-000000000021','a7260000-0000-4000-8000-000000000011',100,current_date-8,'Declared statement');
do $$ declare x record; begin
 select * into x from public.portfolio_summary_v1();
 if x.total_value::numeric<>1500 or x.gain::numeric<>600 or x.stale_quotes<>1 or x.missing_quotes<>0 then raise exception 'Wrong valuation: %',x; end if;
end $$;
select public.portfolio_set_quote_v1('a7260000-0000-4000-8000-000000000021','a7260000-0000-4000-8000-000000000011',100,current_date,'Declared statement');
select t.expect_fail($q$select public.portfolio_set_quote_v1('a7260000-0000-4000-8000-000000000021','a7260000-0000-4000-8000-000000000011',100,current_date-1,'Older')$q$,'Older manual quote rejected');
select t.expect_fail($q$select public.portfolio_set_quote_v1('a7260000-0000-4000-8000-000000000021','a7260000-0000-4000-8000-000000000011',100,current_date+1,'Future')$q$,'Future quote rejected');
select t.expect_fail($q$select public.portfolio_record_v1(gen_random_uuid(),'a7260000-0000-4000-8000-000000000021',current_date,'sell','a7260000-0000-4000-8000-000000000011',12,100,null,0)$q$,'Overselling rejected');
select t.expect_fail($q$select public.portfolio_record_v1(gen_random_uuid(),'a7260000-0000-4000-8000-000000000021',current_date,'buy','a7260000-0000-4000-8000-000000000012',1,10,null,0)$q$,'Mixed currency rejected');
select t.expect_fail($q$select public.portfolio_record_v1(gen_random_uuid(),'a7260000-0000-4000-8000-000000000021',current_date,'withdrawal',null,null,null,401,0)$q$,'Negative cash rejected');
select t.expect_fail($q$select public.portfolio_record_v1(gen_random_uuid(),'a7260000-0000-4000-8000-000000000021',current_date-20,'deposit',null,null,null,1,0)$q$,'Chronology enforced');
select t.expect_fail($q$select public.portfolio_record_v1(gen_random_uuid(),'a7260000-0000-4000-8000-000000000021',current_date+1,'deposit',null,null,null,1,0)$q$,'Future transaction rejected');
select t.expect_fail($q$select public.portfolio_record_v1('a7260000-0000-4000-8000-000000000031','a7260000-0000-4000-8000-000000000021',current_date-10,'deposit',null,null,null,999,0)$q$,'Mismatched replay rejected');
select t.expect_fail($q$update public.portfolio_transactions set amount=99$q$,'Direct transaction edit denied');
select t.expect_fail($q$update public.portfolio_manual_quotes set price=0$q$,'Direct quote edit denied');
select t.expect_fail($q$select public.portfolio_delete_latest_v1('a7260000-0000-4000-8000-000000000021','a7260000-0000-4000-8000-000000000031')$q$,'Only latest transaction removable');
select public.portfolio_delete_latest_v1('a7260000-0000-4000-8000-000000000021','a7260000-0000-4000-8000-000000000037');
do $$ declare x record; begin
  select * into x from public.portfolio_summary_v1();
  if x.cash::numeric<>500 or x.total_value::numeric<>1600 or x.gain::numeric<>600 then raise exception 'Latest correction valuation %',x; end if;
end $$;
-- Another owner (even an application administrator) cannot see or mutate private ledgers.
reset role;
update public.profiles set role='admin' where id='a7260000-0000-4000-8000-000000000002';
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"a7260000-0000-4000-8000-000000000002","role":"authenticated"}',true);
select t.expect_count($q$select * from public.tracked_portfolios$q$,0,'No cross-owner portfolios');
select t.expect_count($q$select * from public.portfolio_transactions$q$,0,'No cross-owner transactions');
select t.expect_count($q$select * from public.portfolio_manual_quotes$q$,0,'No cross-owner prices');
select t.expect_count($q$select * from public.portfolio_summary_v1()$q$,0,'No cross-owner summary');
do $$ begin if public.portfolio_detail_v1('a7260000-0000-4000-8000-000000000021') is not null then raise exception 'Cross owner detail';end if;end $$;
select t.expect_fail($q$select public.portfolio_record_v1(gen_random_uuid(),'a7260000-0000-4000-8000-000000000021',current_date,'deposit',null,null,null,1,0)$q$,'Admin cannot append another owner');
select t.expect_fail($q$select public.portfolio_delete_v1('a7260000-0000-4000-8000-000000000021')$q$,'Other owner cannot delete');
-- Paid/admin quota; membership downgrade preserves reads/deletion, only oldest stays editable.
reset role;
update public.profiles set role='admin' where id='a7260000-0000-4000-8000-000000000001';
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"a7260000-0000-4000-8000-000000000001","role":"authenticated"}',true);
select public.portfolio_create_v1('a7260000-0000-4000-8000-000000000022','Second USD','cto','USD');
select public.portfolio_record_v1('a7260000-0000-4000-8000-000000000038','a7260000-0000-4000-8000-000000000022',current_date,'deposit',null,null,null,1000,0);
reset role;
update public.profiles set role='member' where id='a7260000-0000-4000-8000-000000000001';
set local role authenticated;
select t.expect_count($q$select * from public.portfolio_summary_v1()$q$,2,'Downgrade reads both');
select t.expect_count($q$select * from public.portfolio_summary_v1() where editable$q$,1,'Downgrade only oldest editable');
select t.expect_fail($q$select public.portfolio_record_v1(gen_random_uuid(),'a7260000-0000-4000-8000-000000000022',current_date,'deposit',null,null,null,1,0)$q$,'Downgrade extra portfolio locked');
-- Import transaction is atomic, even if an earlier row was valid.
select t.expect_fail($q$select public.portfolio_import_v1('a7260000-0000-4000-8000-000000000021',jsonb_build_array(
  jsonb_build_object('id','a7260000-0000-4000-8000-000000000039','date',current_date,'kind','deposit','amount','10','fee','0','currency','EUR'),
  jsonb_build_object('id','a7260000-0000-4000-8000-000000000040','date',current_date,'kind','withdrawal','amount','999999','fee','0','currency','EUR')))$q$,'Invalid import rolls back entire batch');
select t.expect_count($q$select * from public.portfolio_transactions where id='a7260000-0000-4000-8000-000000000039'$q$,0,'No partial import');
select public.portfolio_import_v1('a7260000-0000-4000-8000-000000000021',jsonb_build_array(
  jsonb_build_object('id','a7260000-0000-4000-8000-000000000039','date',current_date,'kind','deposit','amount','10','fee','0','currency','EUR')));
select public.portfolio_import_v1('a7260000-0000-4000-8000-000000000021',jsonb_build_array(
  jsonb_build_object('id','a7260000-0000-4000-8000-000000000039','date',current_date,'kind','deposit','amount','10','fee','0','currency','EUR')));
select t.expect_count($q$select * from public.portfolio_transactions where id='a7260000-0000-4000-8000-000000000039'$q$,1,'Import replay idempotent');
select public.portfolio_delete_v1('a7260000-0000-4000-8000-000000000022');
select t.expect_count($q$select * from public.portfolio_transactions where portfolio_id='a7260000-0000-4000-8000-000000000022'$q$,0,'Own deletion cascade');
select public.portfolio_delete_v1('a7260000-0000-4000-8000-000000000021');
select t.expect_count($q$select * from public.tracked_portfolios$q$,0,'Own portfolios deleted');
select t.expect_count($q$select * from public.portfolio_manual_quotes$q$,0,'Deletion removes own quotes');
reset role;
set local role anon;
select set_config('request.jwt.claims','',true);
select t.expect_fail($q$select * from public.portfolio_summary_v1()$q$,'Anon cannot call summary');
select t.expect_fail($q$select * from public.tracked_portfolios$q$,'Anon table read denied');
reset role;
rollback;
