begin;
do $$
begin
  if not (select relrowsecurity from pg_class where oid='public.withdrawal_requests'::regclass) then raise exception 'Missing RLS'; end if;
  if has_function_privilege('authenticated','public.record_withdrawal_request(uuid,text,text,text,text)','execute')
    or has_function_privilege('anon','public.claim_withdrawal_receipt(uuid)','execute')
    or has_function_privilege('authenticated','public.finish_withdrawal_receipt(uuid,uuid,text,text)','execute')
    then raise exception 'Privileged withdrawal RPC accessible to users'; end if;
  if not has_function_privilege('service_role','public.record_withdrawal_request(uuid,text,text,text,text)','execute') then raise exception 'Service role missing'; end if;
  if has_column_privilege('authenticated','public.withdrawal_requests','fingerprint','select') then raise exception 'Fingerprint exposed'; end if;
  if has_column_privilege('authenticated','public.withdrawal_requests','declaration','update') then raise exception 'Declaration mutable by users'; end if;
  if has_table_privilege('service_role','public.withdrawal_requests','delete') then raise exception 'Service role should not delete receipt records'; end if;
end $$;

set local role service_role;
do $$
declare
  request_id uuid:='fa671cd5-e050-472c-8bba-20cc2f54321f';
  a jsonb; b jsonb; lease public.withdrawal_requests;
begin
  a:=public.record_withdrawal_request(request_id,repeat('a',64),'qa-withdrawal@example.invalid','fr','Test synthetic withdrawal declaration');
  b:=public.record_withdrawal_request(request_id,repeat('a',64),'qa-withdrawal@example.invalid','fr','Test synthetic withdrawal declaration');
  if a<>b then raise exception 'Idempotence failed'; end if;
  begin
    perform public.record_withdrawal_request(request_id,repeat('c',64),'qa-withdrawal@example.invalid','fr','Other declaration');
    raise exception 'Fingerprint mismatch not blocked';
  exception when others then
    if sqlerrm<>'WITHDRAWAL_REQUEST_MISMATCH' then raise; end if;
  end;
  select * into lease from public.claim_withdrawal_receipt(request_id);
  if lease.id<>request_id or lease.attempts<>1 or lease.receipt_status<>'sending' then raise exception 'Claim failed'; end if;
  if exists(select from public.claim_withdrawal_receipt(request_id)) then raise exception 'Duplicate claim'; end if;
  if public.finish_withdrawal_receipt(request_id,gen_random_uuid(),'sent','fake') then raise exception 'Wrong lease accepted'; end if;
  begin
    perform public.finish_withdrawal_receipt(request_id,lease.claim_token,'sent',null);
    raise exception 'Sent without provider evidence accepted';
  exception when others then
    if sqlerrm<>'WITHDRAWAL_MISSING_PROVIDER_EVIDENCE' then raise; end if;
  end;
  begin
    update public.withdrawal_requests set receipt_status='sent' where id=request_id;
    raise exception 'Invalid sent state accepted';
  exception when check_violation then null;
  end;
  if not public.finish_withdrawal_receipt(request_id,lease.claim_token,'sent','fake-test-provider') then raise exception 'Finish failed'; end if;
  if exists(select from public.claim_withdrawal_receipt(request_id)) then raise exception 'Already sent claimed again'; end if;
  for i in 1..4 loop
    perform public.record_withdrawal_request(gen_random_uuid(),repeat('d',64),'qa-withdrawal@example.invalid','fr','Test synthetic withdrawal declaration');
  end loop;
  begin
    perform public.record_withdrawal_request(gen_random_uuid(),repeat('e',64),'qa-withdrawal@example.invalid','fr','Sixth synthetic withdrawal');
    raise exception 'Recipient cap not enforced';
  exception when others then
    if sqlerrm<>'WITHDRAWAL_RATE_LIMIT' then raise; end if;
  end;
  b:=public.record_withdrawal_request(request_id,repeat('a',64),'qa-withdrawal@example.invalid','fr','Test synthetic withdrawal declaration');
  if b->>'id'<>a->>'id' or b->>'submittedAt'<>a->>'submittedAt' or b->>'receiptStatus'<>'sent' then raise exception 'Idempotence after recipient cap failed'; end if;
end $$;
reset role;
set local role anon;
do $$
begin
  begin
    perform id from public.withdrawal_requests;
    raise exception 'Anonymous read not blocked';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;
set local role authenticated;
select set_config('request.jwt.claims','{}',true);
do $$
begin
  if exists(select id from public.withdrawal_requests) then raise exception 'Non-admin can read requests'; end if;
end $$;
reset role;
insert into auth.users(id,email) values ('55555555-5555-4555-8555-555555555555','garba-withdrawal-admin@example.test');
update public.profiles set role='admin' where id='55555555-5555-4555-8555-555555555555';
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"55555555-5555-4555-8555-555555555555","role":"authenticated"}',true);
do $$
begin
  if not exists(select id from public.withdrawal_requests where id='fa671cd5-e050-472c-8bba-20cc2f54321f') then raise exception 'Admin cannot review receipt'; end if;
  update public.withdrawal_requests set reviewed_at=now() where id='fa671cd5-e050-472c-8bba-20cc2f54321f';
  if not exists(select id from public.withdrawal_requests where id='fa671cd5-e050-472c-8bba-20cc2f54321f' and reviewed_at is not null) then raise exception 'Admin review marker failed'; end if;
end $$;
reset role;
rollback;
