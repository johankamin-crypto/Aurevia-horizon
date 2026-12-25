\set ON_ERROR_STOP on
begin;
insert into auth.users(id,email) values
 ('33333333-3333-4333-8333-333333333333','garba-checkout@example.test'),
 ('44444444-4444-4444-8444-444444444444','garba-other@example.test');
update public.profiles set stripe_customer_id=case id when '33333333-3333-4333-8333-333333333333' then 'cus_fixturea' else 'cus_fixtureb' end
where id in('33333333-3333-4333-8333-333333333333','44444444-4444-4444-8444-444444444444');

set role authenticated;
select set_config('request.jwt.claims','{"sub":"33333333-3333-4333-8333-333333333333","role":"authenticated"}',false);
select t.expect_fail($q$select * from public.billing_checkout_intents$q$,'table checkout privée');
select t.expect_fail($q$select public.billing_reserve_checkout_v1('33333333-3333-4333-8333-333333333333','cus_fixturea','price_fixture_monthly','monthly','fr','https://example.test','test','2026-12-25')$q$,'RPC checkout interdit au membre');
reset role;

set role service_role;
do $$
declare a jsonb;b jsonb;c jsonb;id uuid;u uuid:='33333333-3333-4333-8333-333333333333';
begin
 a:=public.billing_reserve_checkout_v1(u,'cus_fixturea','price_fixture_monthly','monthly','fr','https://example.test','test','2026-12-25');
 b:=public.billing_reserve_checkout_v1(u,'cus_fixturea','price_fixture_yearly','yearly','es','https://example.test','test','2026-12-25');
 if a->>'attempt_id' is distinct from b->>'attempt_id' or b->>'price_id'<>'price_fixture_monthly' then raise exception 'réservation concurrente non stable';end if;
 id:=(a->>'attempt_id')::uuid;
 if not public.billing_mark_checkout_open_v1(u,id,'cs_fixture_a') then raise exception 'mark open';end if;
 if public.billing_mark_checkout_open_v1(u,id,'cs_fixture_b') then raise exception 'session remplacée';end if;
 if public.billing_close_checkout_v1(u,id,'cs_fixture_b') then raise exception 'fermeture session non correspondante';end if;
 if not public.billing_close_checkout_v1(u,id,'cs_fixture_a') then raise exception 'fermeture correcte refusée';end if;
 c:=public.billing_reserve_checkout_v1(u,'cus_fixturea','price_fixture_yearly','yearly','es','https://example.test','test','2026-12-25');
 if c->>'attempt_id'=a->>'attempt_id' or c->>'price_id'<>'price_fixture_yearly' then raise exception 'nouvel essai fermé impossible';end if;
 if public.billing_mark_checkout_open_v1(u,id,'cs_fixture_a') then raise exception 'ancienne tentative écrase nouvelle';end if;
end$$;
select t.expect_fail($q$select public.billing_reserve_checkout_v1('33333333-3333-4333-8333-333333333333','cus_fixtureb','price_fixture_monthly','monthly','fr','https://example.test','test','2026-12-25')$q$,'client Stripe autre profil refusé');
reset role;
set role authenticated;
select t.expect_fail($q$select public.apply_stripe_subscription_v2('cus_fixturea','sub_fixturea','active','investor','33333333-3333-4333-8333-333333333333',now())$q$,'observation Stripe non accessible au membre');
reset role;
set role service_role;
do $$
declare u uuid:='33333333-3333-4333-8333-333333333333';r text;
begin
 r:=public.apply_stripe_subscription_v2('cus_fixturea','sub_fixturea','active','investor',u,now()-interval '10 seconds');
 if r<>'applied' then raise exception 'observation récente non appliquée: %',r;end if;
 r:=public.apply_stripe_subscription_v2('cus_fixturea','sub_fixturea','canceled','free',u,now()-interval '20 seconds');
 if r<>'ignored_stale_observation' then raise exception 'observation ancienne non refusée: %',r;end if;
 if (select subscription_status from public.profiles where id=u)<>'active' then raise exception 'statut régressé';end if;
 r:=public.apply_stripe_subscription_v2('cus_fixturea','sub_fixturea','canceled','free',u,now());
 if r<>'applied' then raise exception 'nouvel état réel refusé';end if;
end$$;
reset role;
rollback;
\echo '=== GARBA checkout : OK ==='
