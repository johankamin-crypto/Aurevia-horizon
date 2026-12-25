-- =============================================================================
-- Aurevia Horizon — migration 011 : questionnaire de profil et agent pédagogique
--
--   * learning_profiles : réponses FACULTATIVES au questionnaire (connaissances,
--     thèmes d'intérêt, situation générale). Jamais de revenus, de patrimoine ni
--     de goût du risque : le profil sert uniquement à adapter le parcours
--     d'apprentissage, jamais à proposer un produit.
--   * agent_messages : historique de l'agent pédagogique, visible par son seul
--     propriétaire, effaçable par lui, purgé après 30 jours.
--   * agent_reserve_message() : seul chemin d'écriture d'une question. Vérifie
--     en base le quota quotidien (identique pour tous) et un plafond global
--     (protection des coûts), sous verrou pour éviter les courses.
--   * agent_save_reply() / agent_release_message() : réservées au serveur
--     (service_role) — un membre ne peut ni fabriquer une réponse de l'agent
--     ni annuler le décompte d'une question.
--
-- Aucune table ni politique existante n'est modifiée.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- 1. Profil d'apprentissage (questionnaire)
-- ---------------------------------------------------------------------------
create table public.learning_profiles (
  user_id     uuid primary key default auth.uid() references public.profiles (id) on delete cascade,
  knowledge   text[] not null default '{}'
              constraint learning_profiles_knowledge_chk
              check (knowledge <@ array['stock_market', 'etf', 'pea', 'brvm', 'us_markets']::text[]),
  interests   text[] not null default '{}'
              constraint learning_profiles_interests_chk
              check (interests <@ array['pea', 'etf', 'us_equities', 'brvm', 'emergency_savings', 'real_estate']::text[]),
  situation   text
              constraint learning_profiles_situation_chk
              check (situation in ('student', 'employee', 'self_employed', 'job_seeker', 'retired', 'other')),
  updated_at  timestamptz not null default now()
);

comment on table public.learning_profiles is
  'Questionnaire facultatif : adapte le parcours d''apprentissage. Ne contient ni revenus, ni patrimoine, ni goût du risque.';

alter table public.learning_profiles enable row level security;

create policy learning_profiles_select_own on public.learning_profiles
  for select to authenticated using (user_id = (select auth.uid()));
create policy learning_profiles_insert_own on public.learning_profiles
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy learning_profiles_update_own on public.learning_profiles
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy learning_profiles_delete_own on public.learning_profiles
  for delete to authenticated using (user_id = (select auth.uid()));

revoke all on public.learning_profiles from anon, authenticated;
grant select, delete on public.learning_profiles to authenticated;
grant insert (knowledge, interests, situation) on public.learning_profiles to authenticated;
grant update (knowledge, interests, situation) on public.learning_profiles to authenticated;

create or replace function public.learning_profiles_touch()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger learning_profiles_touch
  before update on public.learning_profiles
  for each row execute function public.learning_profiles_touch();

-- ---------------------------------------------------------------------------
-- 2. Historique de l'agent pédagogique
-- ---------------------------------------------------------------------------
create table public.agent_messages (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references public.profiles (id) on delete cascade,
  role        text not null constraint agent_messages_role_chk check (role in ('user', 'assistant')),
  content     text not null constraint agent_messages_content_chk check (char_length(content) between 1 and 6000),
  flagged     boolean not null default false,
  created_at  timestamptz not null default now()
);

comment on table public.agent_messages is
  'Échanges avec l''agent pédagogique. Visibles et effaçables par leur seul propriétaire ; purgés après 30 jours.';
comment on column public.agent_messages.flagged is
  'Réponse de l''agent remplacée par un message neutre (langage prescriptif détecté).';

create index agent_messages_user_created_idx on public.agent_messages (user_id, created_at desc);
create index agent_messages_created_idx on public.agent_messages (created_at);

alter table public.agent_messages enable row level security;

create policy agent_messages_select_own on public.agent_messages
  for select to authenticated using (user_id = (select auth.uid()));
create policy agent_messages_delete_own on public.agent_messages
  for delete to authenticated using (user_id = (select auth.uid()));

-- Aucune écriture directe : les questions passent par agent_reserve_message(),
-- les réponses par agent_save_reply() (serveur uniquement).
revoke all on public.agent_messages from anon, authenticated;
grant select, delete on public.agent_messages to authenticated;

-- ---------------------------------------------------------------------------
-- 3. Réservation d'une question (quota quotidien + plafond global)
-- ---------------------------------------------------------------------------
create or replace function public.agent_reserve_message(p_content text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  c_daily_limit  constant integer := 10;   -- identique pour tous les membres
  c_global_limit constant integer := 1000; -- protection des coûts, tous membres confondus
  v_uid      uuid := auth.uid();
  v_tz       text;
  v_day      timestamptz;
  v_used     integer;
  v_global   integer;
  v_id       bigint;
  v_content  text := btrim(coalesce(p_content, ''));
begin
  if v_uid is null then
    raise exception 'AUREVIA_UNAUTHENTICATED' using errcode = '42501';
  end if;
  if char_length(v_content) < 1 or char_length(v_content) > 1000 then
    raise exception 'AUREVIA_AGENT_INVALID' using errcode = '22023';
  end if;

  -- Un seul calcul de quota à la fois par membre (double clic, onglets multiples)
  perform pg_advisory_xact_lock(hashtextextended('agent:' || v_uid::text, 0));

  -- Effacement des échanges de plus de 30 jours de ce membre (en plus de la purge globale)
  delete from public.agent_messages where user_id = v_uid and created_at < now() - interval '30 days';

  select coalesce(nullif(timezone, ''), 'Europe/Paris') into v_tz from public.profiles where id = v_uid;
  if not found then
    raise exception 'AUREVIA_UNAUTHENTICATED' using errcode = '42501';
  end if;
  begin
    v_day := date_trunc('day', now() at time zone v_tz) at time zone v_tz;
  exception when others then
    v_day := date_trunc('day', now() at time zone 'Europe/Paris') at time zone 'Europe/Paris';
  end;

  select count(*) into v_used
    from public.agent_messages
   where user_id = v_uid and role = 'user' and created_at >= v_day;
  if v_used >= c_daily_limit then
    raise exception 'AUREVIA_AGENT_QUOTA' using errcode = 'P0001';
  end if;

  select count(*) into v_global
    from public.agent_messages
   where role = 'user' and created_at >= now() - interval '24 hours';
  if v_global >= c_global_limit then
    raise exception 'AUREVIA_AGENT_BUSY' using errcode = 'P0001';
  end if;

  insert into public.agent_messages (user_id, role, content)
  values (v_uid, 'user', v_content)
  returning id into v_id;

  return jsonb_build_object('id', v_id, 'remaining', c_daily_limit - v_used - 1, 'limit', c_daily_limit);
end;
$$;

-- ---------------------------------------------------------------------------
-- 4. Réponse de l'agent et annulation d'une question (serveur uniquement)
-- ---------------------------------------------------------------------------
create or replace function public.agent_save_reply(p_user_id uuid, p_question_id bigint, p_content text, p_flagged boolean)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id bigint;
begin
  if not exists (
    select 1 from public.agent_messages where id = p_question_id and user_id = p_user_id and role = 'user'
  ) then
    raise exception 'AUREVIA_NOT_FOUND' using errcode = 'P0002';
  end if;
  insert into public.agent_messages (user_id, role, content, flagged)
  values (p_user_id, 'assistant', left(btrim(p_content), 6000), coalesce(p_flagged, false))
  returning id into v_id;
  return v_id;
end;
$$;

-- Appelée quand l'IA n'a pas pu répondre : la question est retirée et n'est pas décomptée.
create or replace function public.agent_release_message(p_user_id uuid, p_question_id bigint)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.agent_messages where id = p_question_id and user_id = p_user_id and role = 'user';
$$;

-- Purge globale (tâche de nettoyage) : échanges de plus de 30 jours.
create or replace function public.agent_purge_old()
returns integer
language sql
security definer
set search_path = ''
as $$
  with d as (delete from public.agent_messages where created_at < now() - interval '30 days' returning 1)
  select count(*)::integer from d;
$$;

revoke execute on function
  public.agent_reserve_message(text),
  public.agent_save_reply(uuid, bigint, text, boolean),
  public.agent_release_message(uuid, bigint),
  public.agent_purge_old(),
  public.learning_profiles_touch()
from public, anon, authenticated;

grant execute on function public.agent_reserve_message(text) to authenticated;
grant execute on function
  public.agent_save_reply(uuid, bigint, text, boolean),
  public.agent_release_message(uuid, bigint),
  public.agent_purge_old()
to service_role;
