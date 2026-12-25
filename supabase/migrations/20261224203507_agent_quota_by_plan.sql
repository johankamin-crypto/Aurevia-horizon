-- =============================================================================
-- Aurevia Horizon — migration 014 : limite de questions au guide selon la formule
--
--   * agent_reserve_message_v2() : même rôle que agent_reserve_message() (migration 011),
--     mais la limite quotidienne dépend de la formule, décidée EN BASE :
--       - 3 questions par jour en gratuit ;
--       - 15 questions par jour pour les abonnés (profile_has_paid_access : investor/pro
--         actif, en essai ou en relance de paiement, et les administrateurs).
--     Le plafond global (1 000 questions par 24 h, protection des coûts), le verrou par
--     membre, la purge à 30 jours et les contrôles de longueur sont repris à l'identique.
--
-- Aucune table, politique ni fonction existante n'est modifiée : agent_reserve_message()
-- reste en place (plus appelée par l'application).
-- =============================================================================

create or replace function public.agent_reserve_message_v2(p_content text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  c_free_limit   constant integer := 3;    -- formule gratuite
  c_paid_limit   constant integer := 15;   -- abonnés
  c_global_limit constant integer := 1000; -- protection des coûts, tous membres confondus
  v_uid      uuid := auth.uid();
  v_limit    integer;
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

  -- Un seul calcul de quota à la fois par membre (même verrou que la version 1)
  perform pg_advisory_xact_lock(hashtextextended('agent:' || v_uid::text, 0));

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

  -- Formule décidée en base, jamais d'après une information venant du navigateur
  v_limit := case when public.profile_has_paid_access(v_uid) then c_paid_limit else c_free_limit end;

  select count(*) into v_used
    from public.agent_messages
   where user_id = v_uid and role = 'user' and created_at >= v_day;
  if v_used >= v_limit then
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

  return jsonb_build_object('id', v_id, 'remaining', v_limit - v_used - 1, 'limit', v_limit);
end;
$$;

revoke execute on function public.agent_reserve_message_v2(text) from public, anon, authenticated;
grant execute on function public.agent_reserve_message_v2(text) to authenticated;
