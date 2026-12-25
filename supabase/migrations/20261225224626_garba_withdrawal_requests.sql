-- Additive, isolated feature; no Stripe calls, deletion, or financial side effects.
create table public.withdrawal_requests (
  id uuid primary key,
  fingerprint text not null check (fingerprint ~ '^[0-9a-f]{64}$'),
  submitted_at timestamptz not null default clock_timestamp(),
  receipt_email text not null check (char_length(receipt_email) between 3 and 254),
  locale text not null check (locale in ('fr','en','es')),
  declaration text not null check (char_length(declaration) between 20 and 2500),
  receipt_status text not null default 'pending' check (receipt_status in ('pending','sending','sent','failed','suppressed')),
  claim_token uuid,
  attempts integer not null default 0 check (attempts between 0 and 5),
  attempted_at timestamptz,
  receipt_sent_at timestamptz,
  provider_message_id text,
  reviewed_at timestamptz,
  constraint withdrawal_sent_has_provider_evidence check (
    (receipt_status='sent' and receipt_sent_at is not null and provider_message_id is not null and char_length(btrim(provider_message_id)) between 1 and 200)
    or (receipt_status<>'sent' and receipt_sent_at is null and provider_message_id is null)
  )
);
alter table public.withdrawal_requests enable row level security;
revoke all on public.withdrawal_requests from public, anon, authenticated, service_role;
grant select (id, submitted_at, receipt_email, locale, declaration, receipt_status, attempts, attempted_at, receipt_sent_at, reviewed_at) on public.withdrawal_requests to authenticated;
grant select, insert, update on public.withdrawal_requests to service_role;
create policy withdrawal_admin_read on public.withdrawal_requests for select to authenticated using ((select public.is_admin()));
create index withdrawal_email_time_idx on public.withdrawal_requests(receipt_email,submitted_at desc);
create index withdrawal_time_idx on public.withdrawal_requests(submitted_at desc);

-- Service only, SECURITY INVOKER; public server action validates and binds ID to contents.
-- Global lock keeps the shared daily/hourly caps atomic even during Redis outages.
create function public.record_withdrawal_request(p_id uuid,p_fingerprint text,p_receipt_email text,p_locale text,p_declaration text)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare
  existing public.withdrawal_requests%rowtype;
  now_at timestamptz:=clock_timestamp();
begin
  perform pg_advisory_xact_lock(4219215);
  select * into existing from public.withdrawal_requests where id=p_id;
  if found then
    if existing.fingerprint<>p_fingerprint then raise exception 'WITHDRAWAL_REQUEST_MISMATCH'; end if;
    return jsonb_build_object('id',existing.id,'submittedAt',existing.submitted_at,'receiptStatus',existing.receipt_status);
  end if;
  if (select count(*) from public.withdrawal_requests where submitted_at>now_at-interval '24 hours')>=1000
     or (select count(*) from public.withdrawal_requests where receipt_email=p_receipt_email and submitted_at>now_at-interval '1 hour')>=5 then
    raise exception 'WITHDRAWAL_RATE_LIMIT';
  end if;
  insert into public.withdrawal_requests(id,fingerprint,submitted_at,receipt_email,locale,declaration)
    values(p_id,p_fingerprint,now_at,p_receipt_email,p_locale,p_declaration)
    returning * into existing;
  return jsonb_build_object('id',existing.id,'submittedAt',existing.submitted_at,'receiptStatus',existing.receipt_status);
end $$;

-- Atomic lease; no retry outside a conservative 23-hour provider idempotency window.
-- Aged/failed requests stay visible to the human operator. No automatic financial action.
create function public.claim_withdrawal_receipt(p_id uuid default null)
returns setof public.withdrawal_requests language sql security invoker set search_path='' as $$
  with picked as (
    select id from public.withdrawal_requests
    where (p_id is null or id=p_id) and attempts<5
      and submitted_at>clock_timestamp()-interval '23 hours'
      and (receipt_status='pending'
        or (receipt_status='failed' and attempted_at<clock_timestamp()-interval '1 minute')
        or (receipt_status='sending' and attempted_at<clock_timestamp()-interval '5 minutes'))
    order by submitted_at
    for update skip locked limit 1
  )
  update public.withdrawal_requests r set receipt_status='sending',attempts=r.attempts+1,
    attempted_at=clock_timestamp(),claim_token=gen_random_uuid()
  from picked p where r.id=p.id returning r.*;
$$;

create function public.finish_withdrawal_receipt(p_id uuid,p_claim_token uuid,p_status text,p_provider_message_id text default null)
returns boolean language plpgsql security invoker set search_path='' as $$
declare changed_count integer;
begin
  if p_status is null or p_status not in ('sent','failed','suppressed') then raise exception 'WITHDRAWAL_INVALID_RECEIPT_STATUS'; end if;
  if p_status='sent' and (p_provider_message_id is null or char_length(btrim(p_provider_message_id)) not between 1 and 200) then raise exception 'WITHDRAWAL_MISSING_PROVIDER_EVIDENCE'; end if;
  update public.withdrawal_requests set receipt_status=p_status,claim_token=null,
    receipt_sent_at=case when p_status='sent' then clock_timestamp() else null end,
    provider_message_id=case when p_status='sent' then p_provider_message_id else null end
    where id=p_id and receipt_status='sending' and claim_token=p_claim_token;
  get diagnostics changed_count=row_count;
  return changed_count=1;
end $$;

revoke all on function public.record_withdrawal_request(uuid,text,text,text,text) from public, anon, authenticated;
revoke all on function public.claim_withdrawal_receipt(uuid) from public, anon, authenticated;
revoke all on function public.finish_withdrawal_receipt(uuid,uuid,text,text) from public, anon, authenticated;
grant execute on function public.record_withdrawal_request(uuid,text,text,text,text) to service_role;
grant execute on function public.claim_withdrawal_receipt(uuid) to service_role;
grant execute on function public.finish_withdrawal_receipt(uuid,uuid,text,text) to service_role;

-- Admin manual review marker only; no cancellation or refund, no PII mutation.
grant update (reviewed_at) on public.withdrawal_requests to authenticated;
create policy withdrawal_admin_review on public.withdrawal_requests for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
