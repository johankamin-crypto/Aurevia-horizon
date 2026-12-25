-- GARBA: une intention Stripe durable par profil, jamais de PAN ni d'URL de session.
-- Accès service uniquement. L'application doit confirmer l'état Stripe avant fermeture.
create table public.billing_checkout_intents (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  attempt_id uuid not null unique default gen_random_uuid(),
  customer_id text not null,
  price_id text not null,
  billing_interval text not null check(billing_interval in ('monthly','yearly')),
  checkout_locale text not null check(checkout_locale in ('fr','en','es')),
  app_url text not null,
  mode text not null check(mode in ('test','live')),
  terms_version text not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  state text not null default 'creating' check(state in ('creating','open','closed')),
  session_id text unique
);
alter table public.billing_checkout_intents enable row level security;
revoke all on public.billing_checkout_intents from public,anon,authenticated,service_role;

create or replace function public.billing_reserve_checkout_v1(
 p_user_id uuid,p_customer_id text,p_price_id text,p_interval text,
 p_locale text,p_app_url text,p_mode text,p_terms_version text
)
returns jsonb language plpgsql security definer set search_path='' as $$
declare v_profile public.profiles%rowtype; v_attempt public.billing_checkout_intents%rowtype;
begin
 select * into v_profile from public.profiles where id=p_user_id for update;
 if not found or p_customer_id is null or v_profile.stripe_customer_id is distinct from p_customer_id then
   raise exception 'AUREVIA_BILLING_INVALID' using errcode='42501';
 end if;
 if p_interval not in ('monthly','yearly') or p_locale not in ('fr','en','es') or p_mode not in ('test','live')
   or nullif(p_price_id,'') is null or nullif(p_app_url,'') is null or nullif(p_terms_version,'') is null then
   raise exception 'AUREVIA_BILLING_INVALID' using errcode='22023';
 end if;
 select * into v_attempt from public.billing_checkout_intents where user_id=p_user_id for update;
 if found and v_attempt.state in ('creating','open') then return to_jsonb(v_attempt); end if;
 if v_profile.stripe_subscription_id is not null and v_profile.subscription_status in ('active','trialing','past_due','incomplete','unpaid','paused') then
   raise exception 'AUREVIA_BILLING_EXISTING_SUBSCRIPTION' using errcode='P0001';
 end if;
 insert into public.billing_checkout_intents(user_id,customer_id,price_id,billing_interval,checkout_locale,app_url,mode,terms_version,expires_at)
 values(p_user_id,p_customer_id,p_price_id,p_interval,p_locale,p_app_url,p_mode,p_terms_version,now()+interval '2 hours')
 on conflict(user_id) do update set attempt_id=gen_random_uuid(),customer_id=excluded.customer_id,
 price_id=excluded.price_id,billing_interval=excluded.billing_interval,checkout_locale=excluded.checkout_locale,
 app_url=excluded.app_url,mode=excluded.mode,terms_version=excluded.terms_version,created_at=now(),
 expires_at=excluded.expires_at,state='creating',session_id=null
 returning * into v_attempt;
 return to_jsonb(v_attempt);
end $$;

create or replace function public.billing_mark_checkout_open_v1(p_user_id uuid,p_attempt_id uuid,p_session_id text)
returns boolean language plpgsql security definer set search_path='' as $$
begin
 if nullif(p_session_id,'') is null then return false;end if;
 update public.billing_checkout_intents set state='open',session_id=p_session_id
 where user_id=p_user_id and attempt_id=p_attempt_id and state in ('creating','open')
 and (session_id is null or session_id=p_session_id);
 return found;
end $$;

create or replace function public.billing_close_checkout_v1(p_user_id uuid,p_attempt_id uuid,p_session_id text)
returns boolean language plpgsql security definer set search_path='' as $$
begin
 -- Aucune nouvelle session tant qu'un ancien identifiant ne correspond pas.
 update public.billing_checkout_intents set state='closed'
 where user_id=p_user_id and attempt_id=p_attempt_id and state in ('creating','open')
 and (session_id is not distinct from p_session_id);
 return found;
end $$;

revoke execute on function public.billing_reserve_checkout_v1(uuid,text,text,text,text,text,text,text),
 public.billing_mark_checkout_open_v1(uuid,uuid,text),public.billing_close_checkout_v1(uuid,uuid,text)
 from public,anon,authenticated,service_role;
grant execute on function public.billing_reserve_checkout_v1(uuid,text,text,text,text,text,text,text),
 public.billing_mark_checkout_open_v1(uuid,uuid,text),public.billing_close_checkout_v1(uuid,uuid,text) to service_role;
