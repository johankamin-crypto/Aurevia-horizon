-- =============================================================================
-- Migration 013 — Formation intensive (24 cours, 1 par semaine), réservée aux abonnés
-- -----------------------------------------------------------------------------
-- • Le membre démarre la formation (intensive_start) : le cours 1 s'ouvre ce jour-là,
--   puis un cours de plus tous les 7 jours (calculé dans le fuseau du profil).
-- • Démarrage et enregistrement des quiz exigent un accès payant, vérifié EN BASE
--   (profile_has_paid_access, migration 006). Si l'abonnement s'arrête, la progression
--   est conservée mais plus rien ne peut être enregistré.
-- • Correction 100 % serveur : record_intensive_attempt n'est exécutable que par le
--   rôle serveur ; idempotent sur l'identifiant de tentative.
-- • Ne modifie aucune table, politique ni fonction existante.
-- =============================================================================

create table public.intensive_enrollments (
  user_id    uuid primary key default auth.uid() references public.profiles (id) on delete cascade,
  started_at timestamptz not null default now()
);

comment on table public.intensive_enrollments is
  'Date de démarrage de la formation intensive (abonnés). Écrite uniquement par intensive_start().';

create table public.intensive_progress (
  user_id            uuid not null references public.profiles (id) on delete cascade,
  lesson             smallint not null check (lesson between 1 and 24),
  completed          boolean not null default false,
  best_score         smallint check (best_score between 0 and 5),
  last_score         smallint check (last_score between 0 and 5),
  attempts_count     integer not null default 0 check (attempts_count >= 0),
  last_attempt_id    uuid,
  last_attempted_at  timestamptz,
  first_completed_at timestamptz,
  primary key (user_id, lesson)
);

comment on table public.intensive_progress is
  'Progression de la formation intensive (quiz de 5 questions, validé à 4/5). Écrite uniquement par record_intensive_attempt().';

alter table public.intensive_enrollments enable row level security;
alter table public.intensive_progress enable row level security;

create policy intensive_enrollments_select_own on public.intensive_enrollments
  for select to authenticated using (user_id = (select auth.uid()));

create policy intensive_progress_select_own on public.intensive_progress
  for select to authenticated using (user_id = (select auth.uid()));

revoke all on public.intensive_enrollments from anon, authenticated;
revoke all on public.intensive_progress from anon, authenticated;
grant select on public.intensive_enrollments to authenticated;
grant select on public.intensive_progress to authenticated;

-- -----------------------------------------------------------------------------
-- Nombre de cours ouverts pour un membre (0 s'il n'a pas démarré)
-- -----------------------------------------------------------------------------
create or replace function public.intensive_unlocked_count(p_user_id uuid)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((
    select least(24, greatest(1,
             (((now() at time zone p.timezone)::date - (e.started_at at time zone p.timezone)::date) / 7) + 1))
      from public.intensive_enrollments e
      join public.profiles p on p.id = e.user_id
     where e.user_id = p_user_id), 0);
$$;

-- -----------------------------------------------------------------------------
-- Démarrage par le membre lui-même (abonné uniquement), sans effet s'il a déjà démarré
-- -----------------------------------------------------------------------------
create or replace function public.intensive_start()
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid     uuid := (select auth.uid());
  v_started timestamptz;
begin
  if v_uid is null then
    raise exception 'AUREVIA_AUTH_REQUIRED' using errcode = '42501';
  end if;
  if not public.profile_has_paid_access(v_uid) then
    raise exception 'AUREVIA_PAID_REQUIRED' using errcode = '42501';
  end if;

  insert into public.intensive_enrollments (user_id) values (v_uid)
  on conflict (user_id) do nothing;

  select started_at into v_started from public.intensive_enrollments where user_id = v_uid;
  return v_started;
end;
$$;

-- -----------------------------------------------------------------------------
-- Enregistrement d'une tentative (rôle serveur uniquement, après correction serveur)
-- -----------------------------------------------------------------------------
create or replace function public.record_intensive_attempt(
  p_user_id    uuid,
  p_lesson     integer,
  p_score      integer,
  p_attempt_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row    public.intensive_progress%rowtype;
  v_passed boolean;
  v_dup    boolean := false;
begin
  if p_lesson is null or p_lesson not between 1 and 24 then
    raise exception 'AUREVIA_INTENSIVE_INVALID:lesson' using errcode = '22023';
  end if;
  if p_score is null or p_score not between 0 and 5 then
    raise exception 'AUREVIA_INTENSIVE_INVALID:score' using errcode = '22023';
  end if;
  if p_attempt_id is null then
    raise exception 'AUREVIA_INTENSIVE_INVALID:attempt' using errcode = '22023';
  end if;
  if not public.profile_has_paid_access(p_user_id) then
    raise exception 'AUREVIA_PAID_REQUIRED' using errcode = '42501';
  end if;
  if p_lesson > public.intensive_unlocked_count(p_user_id) then
    raise exception 'AUREVIA_INTENSIVE_LOCKED' using errcode = '42501';
  end if;

  v_passed := p_score >= 4;

  insert into public.intensive_progress as ip
    (user_id, lesson, completed, best_score, last_score, attempts_count,
     last_attempt_id, last_attempted_at, first_completed_at)
  values
    (p_user_id, p_lesson, v_passed, p_score, p_score, 1,
     p_attempt_id, now(), case when v_passed then now() end)
  on conflict (user_id, lesson) do update set
    completed          = ip.completed or excluded.completed,
    best_score         = greatest(coalesce(ip.best_score, 0), excluded.best_score),
    last_score         = excluded.last_score,
    attempts_count     = ip.attempts_count + 1,
    last_attempt_id    = excluded.last_attempt_id,
    last_attempted_at  = now(),
    first_completed_at = coalesce(ip.first_completed_at, excluded.first_completed_at)
  where ip.last_attempt_id is distinct from excluded.last_attempt_id
  returning * into v_row;

  if not found then
    v_dup := true;
    select * into v_row from public.intensive_progress
     where user_id = p_user_id and lesson = p_lesson;
  end if;

  return jsonb_build_object(
    'best_score', v_row.best_score,
    'last_score', v_row.last_score,
    'completed',  v_row.completed,
    'attempts',   v_row.attempts_count,
    'duplicate',  v_dup);
end;
$$;

revoke all on function public.intensive_unlocked_count(uuid) from public, anon, authenticated;
revoke all on function public.intensive_start() from public, anon;
revoke all on function public.record_intensive_attempt(uuid, integer, integer, uuid) from public, anon, authenticated;

grant execute on function public.intensive_unlocked_count(uuid) to service_role;
grant execute on function public.intensive_start() to authenticated;
grant execute on function public.record_intensive_attempt(uuid, integer, integer, uuid) to service_role;
