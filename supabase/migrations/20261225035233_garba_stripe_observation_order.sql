-- GARBA: refuser une observation Stripe commencée avant celle déjà appliquée.
-- Le snapshot est relu chez Stripe, mais deux requêtes simultanées peuvent
-- terminer dans l'ordre inverse. Un verrou seul sur profiles ne suffisait pas.
create table public.billing_state_observations (
 user_id uuid primary key references public.profiles(id) on delete cascade,
 observed_at timestamptz not null
);
alter table public.billing_state_observations enable row level security;
revoke all on public.billing_state_observations from public,anon,authenticated,service_role;

create or replace function public.apply_stripe_subscription_v2(
 p_customer_id text,p_subscription_id text,p_status text,p_tier text,
 p_user_hint uuid,p_observed_at timestamptz
) returns text language plpgsql security definer set search_path='' as $$
declare v_profile public.profiles%rowtype;v_last timestamptz;v_result text;
begin
 if p_observed_at is null or p_observed_at>now()+interval '60 seconds' then
   raise exception 'AUREVIA_BILLING_INVALID_OBSERVATION' using errcode='22023';
 end if;
 select * into v_profile from public.profiles where stripe_customer_id=p_customer_id for update;
 if not found and p_user_hint is not null then
  select * into v_profile from public.profiles
    where id=p_user_hint and (stripe_customer_id is null or stripe_customer_id=p_customer_id) for update;
 end if;
 if not found then return 'profile_not_found'; end if;
 select observed_at into v_last from public.billing_state_observations where user_id=v_profile.id;
 if v_last is not null and p_observed_at<=v_last then return 'ignored_stale_observation';end if;
 -- Fonction historique appelée sous le même verrou au sein de la transaction.
 v_result:=public.apply_stripe_subscription(p_customer_id,p_subscription_id,p_status,p_tier,v_profile.id);
 if v_result='applied' then
   insert into public.billing_state_observations(user_id,observed_at) values(v_profile.id,p_observed_at)
   on conflict(user_id) do update set observed_at=excluded.observed_at;
 end if;
 return v_result;
end $$;
revoke execute on function public.apply_stripe_subscription_v2(text,text,text,text,uuid,timestamptz) from public,anon,authenticated,service_role;
grant execute on function public.apply_stripe_subscription_v2(text,text,text,text,uuid,timestamptz) to service_role;
-- V1 reste temporairement utilisable par le seul service pendant le déploiement
-- coordonné. Le code v2 l'abandonne; aucun nouveau chemin direct public.
