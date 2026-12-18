-- =============================================================================
-- Tests Brique 3 : onboarding, progression idempotente, droits
-- Requiert 10_ et 20_ (schéma t, Bob bbbb…, Dana dddd…)
-- =============================================================================
\set ON_ERROR_STOP on

reset role;
insert into auth.users (id, email) values ('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee', 'eli@example.test');

-- ---------------------------------------------------------------------------
-- ELI (membre) : choix d'onboarding et niveau déclaré
-- ---------------------------------------------------------------------------
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee","role":"authenticated"}', false);

select t.expect_rows($q$update public.profiles set onboarding_path = 'express', self_declared_level = 'beginner' where id = auth.uid()$q$, 1, 'Eli choisit le quiz express et un niveau ressenti');
do $$ begin
  if (select onboarding_chosen_at from public.profiles where id = auth.uid()) is null then raise exception 'ÉCHEC date de choix'; end if;
  raise notice 'OK           date du choix posée automatiquement';
end $$;
select t.expect_rows($q$update public.profiles set onboarding_path = 'direct' where id = auth.uid()$q$, 1, 'Eli change d''avis (accès direct) : jamais enfermé');
select t.expect_fail($q$update public.profiles set onboarding_path = 'vip' where id = auth.uid()$q$, 'Porte d''entrée inconnue');
select t.expect_fail($q$update public.profiles set onboarding_chosen_at = now() - interval '1 year' where id = auth.uid()$q$, 'Eli antidate son choix');
select t.expect_fail($q$update public.profiles set express_quiz_score = 4 where id = auth.uid()$q$, 'Eli s''attribue un score express');
select t.expect_fail($q$update public.profiles set effective_level = 'advanced' where id = auth.uid()$q$, 'Eli s''attribue un niveau validé');

-- Progression : lecture seule côté client
select t.expect_fail($q$insert into public.learning_progress (user_id, course_code, completed, best_score) values (auth.uid(), 'A1', true, 3)$q$, 'Eli écrit sa progression');
select t.expect_fail($q$select public.record_quiz_attempt(auth.uid(), 'A1', 3::smallint, gen_random_uuid())$q$, 'Eli appelle record_quiz_attempt');
select t.expect_fail($q$select public.record_express_quiz(auth.uid(), 4::smallint)$q$, 'Eli appelle record_express_quiz');

-- Signalement sur un cours (anti-doublon ouvert)
select t.expect_rows($q$insert into public.anomaly_reports (target_type, target_id, reason, description) values ('course', 'C1', 'data_error', 'Le délai de règlement semble ancien')$q$, 1, 'Eli signale une anomalie sur le cours C1');
select t.expect_fail($q$insert into public.anomaly_reports (target_type, target_id, reason) values ('course', 'C1', 'display_issue')$q$, 'Second signalement ouvert sur C1 refusé');

-- ---------------------------------------------------------------------------
-- SERVEUR (service_role) : tentatives de quiz
-- ---------------------------------------------------------------------------
reset role;
set role service_role;
select set_config('request.jwt.claims', '', false);

do $$
declare
  u  uuid := 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';
  a1 uuid := gen_random_uuid();
  r  jsonb;
begin
  r := public.record_quiz_attempt(u, '0.1', 1::smallint, a1);
  if (r ->> 'completed')::boolean or (r ->> 'best_score')::int <> 1 or (r ->> 'attempts')::int <> 1 then raise exception 'ÉCHEC 1re tentative %', r; end if;

  -- Double-clic : même identifiant de tentative => aucun effet
  r := public.record_quiz_attempt(u, '0.1', 1::smallint, a1);
  if not (r ->> 'duplicate')::boolean or (r ->> 'attempts')::int <> 1 then raise exception 'ÉCHEC doublon %', r; end if;
  -- Même un score différent sous le même identifiant est ignoré
  r := public.record_quiz_attempt(u, '0.1', 3::smallint, a1);
  if (r ->> 'best_score')::int <> 1 then raise exception 'ÉCHEC rejeu falsifié %', r; end if;

  r := public.record_quiz_attempt(u, '0.1', 3::smallint, gen_random_uuid());
  if not (r ->> 'completed')::boolean or (r ->> 'best_score')::int <> 3 then raise exception 'ÉCHEC réussite %', r; end if;

  -- Une tentative ratée ensuite ne fait ni baisser le meilleur score ni « dé-valider »
  r := public.record_quiz_attempt(u, '0.1', 0::smallint, gen_random_uuid());
  if not (r ->> 'completed')::boolean or (r ->> 'best_score')::int <> 3 or (r ->> 'last_score')::int <> 0 or (r ->> 'attempts')::int <> 3 then
    raise exception 'ÉCHEC régression %', r;
  end if;
  raise notice 'OK           progression idempotente (doublon ignoré, meilleur score conservé, validation définitive)';

  if (select effective_level from public.profiles where id = u) <> 'beginner' then raise exception 'ÉCHEC niveau calculé 1'; end if;
  perform public.record_quiz_attempt(u, '0.2', 2::smallint, gen_random_uuid());
  perform public.record_quiz_attempt(u, 'B2', 3::smallint, gen_random_uuid());
  if (select effective_level from public.profiles where id = u) <> 'intermediate' then raise exception 'ÉCHEC niveau calculé 2'; end if;
  if (select self_declared_level from public.profiles where id = u) <> 'beginner' then raise exception 'ÉCHEC : niveau ressenti modifié par le score'; end if;
  raise notice 'OK           niveau calculé distinct du niveau ressenti (beginner déclaré, intermediate validé)';

  perform public.record_express_quiz(u, 3::smallint);
  if (select express_quiz_score from public.profiles where id = u) <> 3 then raise exception 'ÉCHEC express'; end if;
  if (select count(*) from public.learning_progress where user_id = u) <> 3 then raise exception 'ÉCHEC : le quiz express a écrit la progression'; end if;
  raise notice 'OK           quiz express enregistré à part, sans toucher la progression des cours';
end $$;

select t.expect_fail($q$select public.record_quiz_attempt('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee', 'Z9', 1::smallint, gen_random_uuid())$q$, 'Code de cours inconnu');
select t.expect_fail($q$select public.record_quiz_attempt('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee', 'A1', 4::smallint, gen_random_uuid())$q$, 'Score hors bornes (4/3)');
select t.expect_fail($q$select public.record_quiz_attempt('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee', 'A1', 2::smallint, null)$q$, 'Tentative sans identifiant');
select t.expect_fail($q$select public.record_quiz_attempt('99999999-9999-4999-8999-999999999999', 'A1', 2::smallint, gen_random_uuid())$q$, 'Utilisateur inexistant');
select t.expect_fail($q$select public.record_express_quiz('99999999-9999-4999-8999-999999999999', 2::smallint)$q$, 'Quiz express pour utilisateur inexistant');

-- ---------------------------------------------------------------------------
-- Isolation : Dana ne voit pas la progression d'Eli ; Eli voit la sienne
-- ---------------------------------------------------------------------------
reset role;
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"dddddddd-dddd-4ddd-8ddd-dddddddddddd","role":"authenticated"}', false);
select t.expect_count($q$select 1 from public.learning_progress$q$, 0, 'Dana ne voit pas la progression d''Eli');
select set_config('request.jwt.claims', '{"sub":"eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee","role":"authenticated"}', false);
select t.expect_count($q$select 1 from public.learning_progress$q$, 3, 'Eli lit ses 3 cours');
-- Admin : pas d'accès aux progressions individuelles
select set_config('request.jwt.claims', '{"sub":"cccccccc-cccc-4ccc-8ccc-cccccccccccc","role":"authenticated"}', false);
select t.expect_count($q$select 1 from public.learning_progress$q$, 0, 'Admin ne lit pas les progressions individuelles');

-- Suppression du compte : la progression part avec lui
reset role;
delete from auth.users where id = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';
do $$ begin
  if exists (select 1 from public.learning_progress where user_id = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee') then raise exception 'ÉCHEC cascade'; end if;
  raise notice 'OK           suppression de compte : progression effacée';
end $$;

\echo '=== Tests Brique 3 : OK ==='

