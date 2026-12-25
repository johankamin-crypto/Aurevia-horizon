-- GARBA: registre de consommation séparé du contenu effaçable.
-- Migration additive. Les anciens RPC sont conservés mais leurs droits retirés.
-- Déployer l'application v3 après cette migration, guide en pause entre les deux.
create table public.agent_usage_events (
  question_id bigint primary key,
  user_id uuid not null,
  created_at timestamptz not null default now(),
  state text not null default 'reserved'
    check (state in ('reserved','completed','failed'))
);
comment on table public.agent_usage_events is
  'Métadonnées de consommation sans contenu, conservation maximale cible 48 h. Indépendantes de l’effacement du chat, non accessibles aux membres.';
create index agent_usage_user_created_idx on public.agent_usage_events(user_id, created_at);
create index agent_usage_created_idx on public.agent_usage_events(created_at);
alter table public.agent_usage_events enable row level security;
revoke all on public.agent_usage_events from public, anon, authenticated, service_role;
-- Reprise conservatrice des questions historiques encore dans la fenêtre.
insert into public.agent_usage_events(question_id,user_id,created_at,state)
select id,user_id,created_at,'completed'
from public.agent_messages where role='user' and created_at >= now()-interval '24 hours';

-- Cap collectif sérialisé par un seul verrou xact ; tous les chemins de
-- réservation v3 passent par ce verrou, sans appel externe dans la transaction.
-- Le serveur transmet l'identité de session vérifiée ; aucun client ne peut
-- réserver directement ou consommer le budget global via la Data API.
create or replace function public.agent_reserve_message_v3(p_user_id uuid,p_content text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  c_free_limit constant integer := 3;
  c_paid_limit constant integer := 15;
  c_global_limit constant integer := 1000;
  v_uid uuid := p_user_id;
  v_content text := btrim(coalesce(p_content,''));
  v_limit integer; v_used integer; v_global integer; v_id bigint;
begin
  if v_uid is null or not exists(select 1 from public.profiles where id=v_uid) then
    raise exception 'AUREVIA_UNAUTHENTICATED' using errcode='42501';
  end if;
  if char_length(v_content)<1 or char_length(v_content)>1000 then
    raise exception 'AUREVIA_AGENT_INVALID' using errcode='22023';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('aurevia:agent:global:quota-v3',0));
  perform pg_advisory_xact_lock(hashtextextended('agent-v3:'||v_uid::text,0));
  delete from public.agent_usage_events where created_at < now()-interval '48 hours';
  delete from public.agent_messages where user_id=v_uid and created_at < now()-interval '30 days';
  v_limit := case when public.profile_has_paid_access(v_uid) then c_paid_limit else c_free_limit end;
  -- 24 h glissantes, indépendantes du fuseau modifiable ou de l'historique.
  select count(*) into v_used from public.agent_usage_events
    where user_id=v_uid and state in ('reserved','completed') and created_at >= now()-interval '24 hours';
  if v_used>=v_limit then raise exception 'AUREVIA_AGENT_QUOTA' using errcode='P0001'; end if;
  -- Un appel fournisseur échoué libère le quota membre, PAS le budget collectif :
  -- chaque tentative réservée peut avoir consommé du calcul.
  select count(*) into v_global from public.agent_usage_events where created_at >= now()-interval '24 hours';
  if v_global>=c_global_limit then raise exception 'AUREVIA_AGENT_BUSY' using errcode='P0001'; end if;
  insert into public.agent_messages(user_id,role,content) values(v_uid,'user',v_content) returning id into v_id;
  insert into public.agent_usage_events(question_id,user_id) values(v_id,v_uid);
  return jsonb_build_object('id',v_id,'remaining',v_limit-v_used-1,'limit',v_limit);
end $$;

create or replace function public.agent_usage_summary_v3()
returns jsonb language plpgsql security definer set search_path='' as $$
declare v_uid uuid:=auth.uid(); v_limit integer; v_used integer;
begin
  if v_uid is null or not exists(select 1 from public.profiles where id=v_uid) then
    raise exception 'AUREVIA_UNAUTHENTICATED' using errcode='42501';
  end if;
  v_limit:=case when public.profile_has_paid_access(v_uid) then 15 else 3 end;
  select count(*) into v_used from public.agent_usage_events
    where user_id=v_uid and state in ('reserved','completed') and created_at>=now()-interval '24 hours';
  return jsonb_build_object('remaining',greatest(0,v_limit-v_used),'limit',v_limit);
end $$;

create or replace function public.agent_clear_history_v3()
returns void language plpgsql security definer set search_path='' as $$
declare v_uid uuid:=auth.uid();
begin
  if v_uid is null then raise exception 'AUREVIA_UNAUTHENTICATED' using errcode='42501'; end if;
  perform pg_advisory_xact_lock(hashtextextended('agent-v3:'||v_uid::text,0));
  delete from public.agent_messages where user_id=v_uid;
  -- Le registre sans contenu est distinct ; il expire au plus tard par la purge.
end $$;

create or replace function public.agent_save_reply_v3(p_user_id uuid,p_question_id bigint,p_content text,p_flagged boolean)
returns bigint language plpgsql security definer set search_path='' as $$
declare v_id bigint;
begin
  if p_user_id is null or p_question_id is null or nullif(btrim(p_content),'') is null then
    raise exception 'AUREVIA_AGENT_INVALID' using errcode='22023';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('agent-v3:'||p_user_id::text,0));
  -- Uniquement la réservation précise, une seule finalisation ; rejouer n'insère rien.
  update public.agent_usage_events set state='completed'
    where question_id=p_question_id and user_id=p_user_id and state='reserved';
  if not found then return null; end if;
  -- Une suppression volontaire pendant le traitement ne ressuscite pas le chat.
  if not exists(select 1 from public.agent_messages
    where id=p_question_id and user_id=p_user_id and role='user') then return null; end if;
  insert into public.agent_messages(user_id,role,content,flagged)
    values(p_user_id,'assistant',left(btrim(p_content),6000),coalesce(p_flagged,false)) returning id into v_id;
  return v_id;
end $$;

create or replace function public.agent_release_message_v3(p_user_id uuid,p_question_id bigint)
returns void language plpgsql security definer set search_path='' as $$
begin
  if p_user_id is null then return; end if;
  perform pg_advisory_xact_lock(hashtextextended('agent-v3:'||p_user_id::text,0));
  update public.agent_usage_events set state='failed'
    where question_id=p_question_id and user_id=p_user_id and state='reserved';
  if found then
    delete from public.agent_messages where id=p_question_id and user_id=p_user_id and role='user';
  end if;
end $$;

create or replace function public.agent_purge_old()
returns integer language plpgsql security definer set search_path='' as $$
declare n integer;
begin
  delete from public.agent_messages where created_at<now()-interval '30 days';
  get diagnostics n = row_count;
  delete from public.agent_usage_events where created_at<now()-interval '48 hours';
  return n;
end $$;

-- Neutraliser les voies anciennes; le membre conserve l'effacement via RPC.
revoke delete on public.agent_messages from public,anon,authenticated;
revoke execute on function public.agent_reserve_message(text),public.agent_reserve_message_v2(text),
  public.agent_save_reply(uuid,bigint,text,boolean),public.agent_release_message(uuid,bigint)
  from public,anon,authenticated,service_role;
revoke execute on function public.agent_reserve_message_v3(uuid,text), public.agent_usage_summary_v3(),
  public.agent_clear_history_v3(), public.agent_save_reply_v3(uuid,bigint,text,boolean),
  public.agent_release_message_v3(uuid,bigint)
  from public,anon,authenticated,service_role;
grant execute on function public.agent_usage_summary_v3(),public.agent_clear_history_v3() to authenticated;
grant execute on function public.agent_reserve_message_v3(uuid,text),public.agent_save_reply_v3(uuid,bigint,text,boolean),
  public.agent_release_message_v3(uuid,bigint) to service_role;
revoke execute on function public.agent_purge_old() from public,anon,authenticated;
grant execute on function public.agent_purge_old() to service_role;
