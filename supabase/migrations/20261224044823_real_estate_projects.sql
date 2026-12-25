-- =============================================================================
-- Aurevia Horizon — migration 012 : rubrique immobilier (projets repérés)
--
--   * real_estate_projects : projets publiés par des plateformes de financement
--     participatif agréées par l'AMF (Bricks, Tantiem), repérés par un robot qui
--     lit leurs pages PUBLIQUES et en rédige un résumé factuel.
--   * Le robot (rôle serveur) n'écrit QUE des brouillons. Seul un administrateur
--     publie, après relecture ; la publication est refusée si le texte contient
--     un terme injonctif ou une promesse de gain (contains_prescriptive_language).
--   * Lecture : membres connectés, projets publiés uniquement (rubrique gratuite).
--   * Chaque modification d'un administrateur est tracée (log_admin_action).
--
-- Aucune table ni politique existante n'est modifiée.
-- =============================================================================

create table public.real_estate_projects (
  id              uuid primary key default gen_random_uuid(),
  platform        text not null constraint real_estate_projects_platform_chk check (platform in ('bricks', 'tantiem')),
  source_url      text not null constraint real_estate_projects_source_url_chk check (source_url ~ '^https://[^\s]+$' and char_length(source_url) <= 500),
  title           text not null constraint real_estate_projects_title_chk check (char_length(btrim(title)) between 1 and 200),
  location        text constraint real_estate_projects_location_chk check (char_length(location) <= 200),
  asset_type      text constraint real_estate_projects_asset_type_chk check (char_length(asset_type) <= 120),
  product_type    text not null default 'autre'
                  constraint real_estate_projects_product_type_chk check (product_type in ('obligations', 'immobilier_fractionne', 'autre')),
  announced_rate  text constraint real_estate_projects_rate_chk check (char_length(announced_rate) <= 120),
  duration        text constraint real_estate_projects_duration_chk check (char_length(duration) <= 120),
  min_ticket      text constraint real_estate_projects_ticket_chk check (char_length(min_ticket) <= 120),
  summary         text not null constraint real_estate_projects_summary_chk check (char_length(btrim(summary)) between 1 and 2000),
  risks           jsonb not null default '[]'::jsonb constraint real_estate_projects_risks_chk check (jsonb_typeof(risks) = 'array'),
  flagged         boolean not null default false,
  status          text not null default 'draft'
                  constraint real_estate_projects_status_chk check (status in ('draft', 'published', 'rejected', 'archived')),
  detected_at     timestamptz not null default now(),
  published_at    timestamptz,
  reviewed_by     uuid references public.profiles (id) on delete set null,
  updated_at      timestamptz not null default now(),
  constraint real_estate_projects_source_url_key unique (source_url)
);

comment on table public.real_estate_projects is
  'Projets repérés sur des plateformes agréées AMF (PSFP). Brouillons du robot, publiés uniquement par un administrateur.';
comment on column public.real_estate_projects.announced_rate is
  'Taux tel qu''annoncé par la plateforme (jamais garanti), recopié sans calcul.';
comment on column public.real_estate_projects.flagged is
  'Le brouillon contient un terme injonctif ou une promesse de gain : à corriger avant publication.';

create index real_estate_projects_status_idx on public.real_estate_projects (status, published_at desc);

alter table public.real_estate_projects enable row level security;

create policy real_estate_projects_select on public.real_estate_projects
  for select to authenticated
  using (status = 'published' or public.is_admin());

-- Aucune écriture directe pour les membres ni pour les administrateurs :
-- les brouillons viennent du rôle serveur, les modifications des fonctions ci-dessous.
revoke all on public.real_estate_projects from anon, authenticated;
grant select on public.real_estate_projects to authenticated;

-- ---------------------------------------------------------------------------
-- Modification d'un projet par un administrateur (textes et caractéristiques)
-- ---------------------------------------------------------------------------
create or replace function public.admin_save_real_estate_project(p_id uuid, p_data jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old public.real_estate_projects%rowtype;
  v_risks jsonb := coalesce(p_data -> 'risks', '[]'::jsonb);
begin
  if not public.is_admin() then
    raise exception 'AUREVIA_FORBIDDEN' using errcode = '42501';
  end if;
  if jsonb_typeof(p_data) is distinct from 'object' or jsonb_typeof(v_risks) is distinct from 'array' then
    raise exception 'Données invalides' using errcode = '22023';
  end if;
  select * into v_old from public.real_estate_projects where id = p_id for update;
  if not found then
    raise exception 'AUREVIA_NOT_FOUND' using errcode = 'P0002';
  end if;

  update public.real_estate_projects
     set title          = btrim(p_data ->> 'title'),
         location       = nullif(btrim(p_data ->> 'location'), ''),
         asset_type     = nullif(btrim(p_data ->> 'asset_type'), ''),
         product_type   = coalesce(nullif(p_data ->> 'product_type', ''), 'autre'),
         announced_rate = nullif(btrim(p_data ->> 'announced_rate'), ''),
         duration       = nullif(btrim(p_data ->> 'duration'), ''),
         min_ticket     = nullif(btrim(p_data ->> 'min_ticket'), ''),
         summary        = btrim(p_data ->> 'summary'),
         risks          = v_risks,
         flagged        = public.contains_prescriptive_language(
                            concat_ws(' ', p_data ->> 'title', p_data ->> 'summary', v_risks::text, p_data ->> 'announced_rate')),
         updated_at     = now()
   where id = p_id;

  perform public.log_admin_action('real_estate.update', 'real_estate_project', p_id::text,
    jsonb_build_object('title', v_old.title, 'status', v_old.status));
end;
$$;

-- ---------------------------------------------------------------------------
-- Changement de statut (publication, refus, archivage) par un administrateur
-- ---------------------------------------------------------------------------
create or replace function public.admin_set_real_estate_status(p_id uuid, p_status text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row public.real_estate_projects%rowtype;
begin
  if not public.is_admin() then
    raise exception 'AUREVIA_FORBIDDEN' using errcode = '42501';
  end if;
  if p_status not in ('draft', 'published', 'rejected', 'archived') then
    raise exception 'Statut invalide' using errcode = '22023';
  end if;
  select * into v_row from public.real_estate_projects where id = p_id for update;
  if not found then
    raise exception 'AUREVIA_NOT_FOUND' using errcode = 'P0002';
  end if;

  if p_status = 'published' and public.contains_prescriptive_language(
       concat_ws(' ', v_row.title, v_row.summary, v_row.risks::text, v_row.announced_rate)) then
    raise exception 'AUREVIA_PUBLISH_BLOCKED:prescriptive_language' using errcode = 'P0001';
  end if;
  if p_status = 'published' and jsonb_array_length(v_row.risks) = 0 then
    raise exception 'AUREVIA_PUBLISH_BLOCKED:risks_json' using errcode = 'P0001';
  end if;

  update public.real_estate_projects
     set status       = p_status,
         published_at = case when p_status = 'published' then coalesce(published_at, now()) else published_at end,
         reviewed_by  = auth.uid(),
         updated_at   = now()
   where id = p_id;

  perform public.log_admin_action('real_estate.status', 'real_estate_project', p_id::text,
    jsonb_build_object('from', v_row.status, 'to', p_status, 'title', v_row.title));
end;
$$;

revoke execute on function
  public.admin_save_real_estate_project(uuid, jsonb),
  public.admin_set_real_estate_status(uuid, text)
from public, anon;
grant execute on function
  public.admin_save_real_estate_project(uuid, jsonb),
  public.admin_set_real_estate_status(uuid, text)
to authenticated;
