-- Régressions vérifiées sur fixtures isolées, jamais une base distante.
\set ON_ERROR_STOP on
begin;
insert into auth.users(id,email) values
 ('11111111-1111-4111-8111-111111111111','garba-free@example.test'),
 ('22222222-2222-4222-8222-222222222222','garba-paid@example.test');
update public.profiles set subscription_tier='investor',subscription_status='active'
 where id='22222222-2222-4222-8222-222222222222';

set role authenticated;
select set_config('request.jwt.claims','{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}',false);
select t.expect_fail($q$select public.agent_reserve_message('legacy')$q$,'ancien quota v1 révoqué');
select t.expect_fail($q$select public.agent_reserve_message_v2('legacy')$q$,'ancien quota v2 révoqué');
select t.expect_fail($q$select public.agent_reserve_message_v3('22222222-2222-4222-8222-222222222222','cross')$q$,'pas de réservation via client');
select t.expect_fail($q$select * from public.agent_usage_events$q$,'registre privé');
select t.expect_fail($q$delete from public.agent_messages$q$,'suppression directe révoquée; RPC effacement autorisé');

reset role;
set role service_role;
select public.agent_reserve_message_v3('11111111-1111-4111-8111-111111111111','q1');
select public.agent_reserve_message_v3('11111111-1111-4111-8111-111111111111','q2');
select public.agent_reserve_message_v3('11111111-1111-4111-8111-111111111111','q3');
select t.expect_fail($q$select public.agent_reserve_message_v3('11111111-1111-4111-8111-111111111111','q4')$q$,'4e gratuite bloquée');
reset role;

set role authenticated;
select set_config('request.jwt.claims','{"sub":"11111111-1111-4111-8111-111111111111"}',false);
do $$begin
  if (public.agent_usage_summary_v3()->>'remaining')::int<>0 then raise exception 'quota avant clear';end if;
  perform public.agent_clear_history_v3();
  if (public.agent_usage_summary_v3()->>'remaining')::int<>0 then raise exception 'quota après clear';end if;
  if (select count(*) from public.agent_messages)<>0 then raise exception 'historique non effacé';end if;
end$$;
reset role;
set role service_role;
select t.expect_fail($q$select public.agent_reserve_message_v3('11111111-1111-4111-8111-111111111111','q4')$q$,'clear ne réinitialise pas le quota');
reset role;

-- L'échec libère le quota membre mais le registre reste présent pour le cap global.
do $$
declare q bigint; n bigint;
begin
 select min(question_id) into q from public.agent_usage_events where user_id='11111111-1111-4111-8111-111111111111';
 perform public.agent_release_message_v3('11111111-1111-4111-8111-111111111111',q);
 if (select state from public.agent_usage_events where question_id=q)<>'failed' then raise exception 'échec non tracé';end if;
 if (select count(*) from public.agent_usage_events where user_id='11111111-1111-4111-8111-111111111111')<>3 then raise exception 'cap collectif perdu';end if;
 q:=(public.agent_reserve_message_v3('11111111-1111-4111-8111-111111111111','retry')->>'id')::bigint;
 n:=public.agent_save_reply_v3('11111111-1111-4111-8111-111111111111',q,'réponse neutre',false);
 if n is null or public.agent_save_reply_v3('11111111-1111-4111-8111-111111111111',q,'rejouée',false) is not null then raise exception 'finalisation non idempotente';end if;
 perform public.agent_release_message_v3('11111111-1111-4111-8111-111111111111',q);
 if (select state from public.agent_usage_events where question_id=q)<>'completed' then raise exception 'réponse terminée libérée';end if;
end$$;

set role service_role;
do $$begin
 for i in 1..15 loop perform public.agent_reserve_message_v3('22222222-2222-4222-8222-222222222222','question '||i); end loop;
end$$;
select t.expect_fail($q$select public.agent_reserve_message_v3('22222222-2222-4222-8222-222222222222','16e')$q$,'16e payante bloquée');
reset role;

-- Approcher le plafond global même si les messages ont été supprimés.
insert into public.agent_usage_events(question_id,user_id,state)
select -i,'22222222-2222-4222-8222-222222222222','failed'
from generate_series(1,1000-(select count(*)::int from public.agent_usage_events where created_at>=now()-interval '24 hours')) i;
update public.agent_usage_events set state='failed' where user_id='11111111-1111-4111-8111-111111111111';
set role service_role;
select t.expect_fail($q$select public.agent_reserve_message_v3('11111111-1111-4111-8111-111111111111','plafond')$q$,'plafond collectif même avec tentatives échouées');
reset role;
rollback;
\echo '=== GARBA quota v3 : OK ==='
