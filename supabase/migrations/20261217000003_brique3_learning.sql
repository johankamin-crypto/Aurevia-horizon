-- =============================================================================
-- Aurévia Horizon — Brique 3 — Onboarding souple, cours, quiz, progression
-- Aucune nouvelle table : colonnes ajoutées à `profiles` et `learning_progress`.
--
-- Séparation stricte :
--   * self_declared_level / onboarding_path : choix du membre (modifiables par lui) ;
--   * learning_progress, express_quiz_*, effective_level : résultats validés,
--     écrits UNIQUEMENT par le serveur après correction (service_role), jamais
--     par le client. Aucun de ces champs ne verrouille un accès.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- 1. profiles : choix d'onboarding et quiz express
-- ---------------------------------------------------------------------------
alter table public.profiles
  add column onboarding_path text constraint profiles_onboarding_path_chk
    check (onboarding_path in ('full', 'express', 'direct')),
  add column onboarding_chosen_at timestamptz,
  add column express_quiz_score smallint constraint profiles_express_score_chk
    check (express_quiz_score is null or express_quiz_score between 0 and 4),
  add column express_quiz_at timestamptz,
  add constraint profiles_express_pair_chk check ((express_quiz_score is null) = (express_quiz_at is null));

-- Le membre peut choisir (et rechanger) sa porte d'entrée ; la date est posée par le trigger
grant update (onboarding_path) on public.profiles to authenticated;

-- Garde mise à jour : nouveaux champs protégés + horodatage automatique du choix
create or replace function public.profiles_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' and not public.is_system_role() then
    if new.id                     is distinct from old.id
    or new.role                   is distinct from old.role
    or new.effective_level        is distinct from old.effective_level
    or new.subscription_tier      is distinct from old.subscription_tier
    or new.subscription_status    is distinct from old.subscription_status
    or new.stripe_customer_id     is distinct from old.stripe_customer_id
    or new.stripe_subscription_id is distinct from old.stripe_subscription_id
    or new.express_quiz_score     is distinct from old.express_quiz_score
    or new.express_quiz_at        is distinct from old.express_quiz_at
    or new.created_at             is distinct from old.created_at then
      raise exception 'AUREVIA_PROTECTED_FIELD' using errcode = '42501';
    end if;
  end if;

  if tg_op = 'UPDATE' and new.onboarding_path is distinct from old.onboarding_path then
    new.onboarding_chosen_at := case when new.onboarding_path is null then null else now() end;
  elsif tg_op = 'INSERT' and new.onboarding_path is not null then
    new.onboarding_chosen_at := now();
  end if;

  -- Fuseau IANA valide (lève 22023 sinon)
  perform now() at time zone new.timezone;
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- 2. learning_progress : traçabilité des tentatives et anti double-soumission
-- ---------------------------------------------------------------------------
alter table public.learning_progress
  add column last_score smallint constraint learning_last_score_chk
    check (last_score is null or last_score between 0 and 3),
  add column attempts_count integer not null default 0 constraint learning_attempts_chk check (attempts_count >= 0),
  add column last_attempt_id uuid,
  add column first_completed_at timestamptz,
  add constraint learning_completed_date_chk check (not completed or first_completed_at is not null);

-- ---------------------------------------------------------------------------
-- 3. Niveau calculé (informatif, ne verrouille rien)
-- ---------------------------------------------------------------------------
create or replace function public.compute_effective_level(p_user_id uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select case
           when count(*) filter (where completed) >= 6 then 'advanced'
           when count(*) filter (where completed) >= 3 then 'intermediate'
           when count(*) filter (where completed) >= 1 then 'beginner'
           else null
         end
    from public.learning_progress
   where user_id = p_user_id;
$$;

-- ---------------------------------------------------------------------------
-- 4. Enregistrement d'une tentative de quiz (appel serveur uniquement)
--    Idempotent : même p_attempt_id rejoué (double-clic, retry réseau) => aucun effet.
--    Atomique : un seul UPSERT sous la contrainte UNIQUE(user_id, course_code).
--    Réussite = au moins 2 bonnes réponses sur 3. best_score ne baisse jamais,
--    completed ne repasse jamais à false.
-- ---------------------------------------------------------------------------
create or replace function public.record_quiz_attempt(
  p_user_id     uuid,
  p_course_code text,
  p_score       integer,
  p_attempt_id  uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row    public.learning_progress%rowtype;
  v_passed boolean;
  v_dup    boolean := false;
  v_level  text;
begin
  if p_score is null or p_score not between 0 and 3 then
    raise exception 'Score invalide' using errcode = '22023';
  end if;
  if p_attempt_id is null then
    raise exception 'Identifiant de tentative requis' using errcode = '22023';
  end if;
  v_passed := p_score >= 2;

  insert into public.learning_progress as lp
    (user_id, course_code, completed, best_score, last_score, attempts_count,
     last_attempt_id, last_attempted_at, first_completed_at)
  values
    (p_user_id, p_course_code, v_passed, p_score, p_score, 1,
     p_attempt_id, now(), case when v_passed then now() end)
  on conflict (user_id, course_code) do update set
    completed          = lp.completed or excluded.completed,
    best_score         = greatest(coalesce(lp.best_score, 0), excluded.best_score),
    last_score         = excluded.last_score,
    attempts_count     = lp.attempts_count + 1,
    last_attempt_id    = excluded.last_attempt_id,
    last_attempted_at  = now(),
    first_completed_at = coalesce(lp.first_completed_at, excluded.first_completed_at)
  where lp.last_attempt_id is distinct from excluded.last_attempt_id
  returning * into v_row;

  if not found then
    v_dup := true;
    select * into v_row from public.learning_progress
     where user_id = p_user_id and course_code = p_course_code;
  else
    v_level := public.compute_effective_level(p_user_id);
    update public.profiles
       set effective_level = v_level
     where id = p_user_id and effective_level is distinct from v_level;
  end if;

  return jsonb_build_object(
    'best_score', v_row.best_score,
    'last_score', v_row.last_score,
    'completed', v_row.completed,
    'attempts', v_row.attempts_count,
    'duplicate', v_dup);
end;
$$;

-- Quiz express (positionnement, 4 questions) : n'écrit PAS learning_progress
create or replace function public.record_express_quiz(p_user_id uuid, p_score integer)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_score is null or p_score not between 0 and 4 then
    raise exception 'Score invalide' using errcode = '22023';
  end if;
  update public.profiles
     set express_quiz_score = p_score::smallint,
         express_quiz_at = now()
   where id = p_user_id;
  if not found then
    raise exception 'AUREVIA_NOT_FOUND' using errcode = 'P0002';
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- 5. Privilèges : écritures de résultats réservées au serveur
-- ---------------------------------------------------------------------------
revoke execute on function
  public.compute_effective_level(uuid),
  public.record_quiz_attempt(uuid, text, integer, uuid),
  public.record_express_quiz(uuid, integer)
from public, anon, authenticated;

grant execute on function
  public.compute_effective_level(uuid),
  public.record_quiz_attempt(uuid, text, integer, uuid),
  public.record_express_quiz(uuid, integer)
to service_role;
