-- =============================================================================
-- Aurevia Horizon — Étape 7 — Socle multilingue fr / en / es
--
-- POURQUOI CETTE MIGRATION EST NÉCESSAIRE
-- 1. La langue doit être connue SANS navigateur : les e-mails (récapitulatif
--    mensuel, brief, événements, bienvenue) sont envoyés par des crons qui n'ont
--    ni cookie ni en-tête Accept-Language. Elle doit donc vivre sur le profil.
-- 2. Le contrôle des termes injonctifs (publication des fiches) ne couvrait que
--    le français : une fiche rédigée en anglais ou en espagnol passait le filtre.
--
-- CE QUI CHANGE (aucune table ajoutée, aucune politique RLS modifiée) :
--   - profiles.locale : 'fr' | 'en' | 'es', NULL = pas encore choisie (repli applicatif).
--     Modifiable par le membre lui-même (liste blanche des colonnes : + locale).
--   - handle_new_user() : reprend la langue transmise à l'inscription (métadonnées), si valide.
--   - claim_alert_batch() : renvoie aussi la langue (repli 'fr').
--   - contains_prescriptive_language() : motifs anglais et espagnols ajoutés.
-- =============================================================================

alter table public.profiles
  add column locale text
  constraint profiles_locale_chk check (locale in ('fr', 'en', 'es'));

comment on column public.profiles.locale is
  'Langue de l''interface et des e-mails. NULL = non choisie : repli cookie, puis Accept-Language, puis fr.';

grant update (locale) on public.profiles to authenticated;

-- ---------------------------------------------------------------------------
-- Inscription : langue issue des métadonnées (valeur hors liste => NULL, jamais d'erreur)
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_locale text := lower(coalesce(new.raw_user_meta_data ->> 'locale', ''));
begin
  insert into public.profiles (id, display_name, locale)
  values (
    new.id,
    nullif(left(trim(coalesce(new.raw_user_meta_data ->> 'display_name', '')), 80), ''),
    case when v_locale in ('fr', 'en', 'es') then v_locale end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- File d'envoi : + langue du membre
-- ---------------------------------------------------------------------------
drop function public.claim_alert_batch(uuid, integer);

create or replace function public.claim_alert_batch(p_batch_id uuid, p_limit integer default 50)
returns table (
  id uuid, user_id uuid, event_type text, dedup_key text, payload_json jsonb, attempts integer,
  email text, timezone text, preferred_currency text, opted_out boolean, suppressed boolean, entitled boolean, locale text)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
begin
  -- Reprise : une alerte restée « processing » plus de 10 min (crash, timeout) repart en file,
  -- ou passe en échec définitif si le plafond de 5 tentatives est atteint.
  update public.alerts_log
     set status = case when attempts >= 5 then 'failed' else 'pending' end,
         last_error = 'stuck_processing_recovered',
         next_attempt_at = now()
   where status = 'processing'
     and locked_at < now() - interval '10 minutes';

  return query
  with picked as (
    select a.id
      from public.alerts_log a
     where a.status = 'pending' and a.channel = 'email' and a.next_attempt_at <= now()
     order by a.next_attempt_at, a.id
     limit least(greatest(p_limit, 1), 500)
       for update skip locked
  ), upd as (
    update public.alerts_log a
       set status = 'processing', locked_at = now(), attempts = a.attempts + 1, batch_id = p_batch_id
      from picked
     where a.id = picked.id
    returning a.id, a.user_id, a.event_type, a.dedup_key, a.payload_json, a.attempts
  )
  select upd.id, upd.user_id, upd.event_type, upd.dedup_key, upd.payload_json, upd.attempts,
         u.email::text, p.timezone, p.preferred_currency, p.email_alerts_opt_out, (p.email_suppressed_at is not null),
         public.profile_has_paid_access(p.id),
         coalesce(p.locale, 'fr')
    from upd
    join public.profiles p on p.id = upd.user_id
    left join auth.users u on u.id = upd.user_id;
end;
$$;

revoke execute on function public.claim_alert_batch(uuid, integer) from public, anon, authenticated;
grant execute on function public.claim_alert_batch(uuid, integer) to service_role;

-- ---------------------------------------------------------------------------
-- Détecteur de langage prescriptif : fr (inchangé) + en + es
-- Miroir exact de src/lib/domain/compliance.ts
-- ---------------------------------------------------------------------------
create or replace function public.contains_prescriptive_language(p_text text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select coalesce(lower(p_text), '') ~ any (array[
    -- français
    '(à|a) acheter',
    '\machetez\M', '\mvendez\M', '\mrenforcez\M',
    'il faut (acheter|vendre|investir|renforcer)',
    'point d.entr(é|e)e (id(é|e)al|parfait)',
    'rendements? garantis?', 'gains? garantis?', 'performances? garanties?', 'profits? garantis?',
    'sans (aucun )?risque',
    'opportunit(é|e)s? (à|a) saisir',
    '(ne )?(ratez|manquez) pas',
    '(à|a) ne pas (rater|manquer)',
    'recommandation d.achat', 'conseil d.achat', 'signal d.achat',
    'meilleur moment pour (acheter|investir)',
    -- anglais
    'strong buy', 'buy now', 'must buy', 'must[- ]have stock',
    '\mbuy (this|these|the dip)\M', '\msell now\M',
    'you should (buy|sell|invest)',
    'ideal entry( point)?', 'perfect entry( point)?',
    'guaranteed (return|returns|profit|profits|gain|gains|income|yield)',
    '\mrisk[- ]free\M', 'no risk',
    'don.t miss( out)?', 'opportunity not to (be )?miss',
    'buy recommendation', 'buy signal',
    'best time to (buy|invest)',
    -- espagnol
    '\mcompre(n)?\M', '\mvenda(n)?\M', '\mcomprar ya\M',
    'hay que (comprar|vender|invertir)',
    'punto de entrada (ideal|perfecto)',
    '(rentabilidad|rendimiento|ganancia|beneficio)(es|s)? garantizad[oa]s?',
    'sin (ning[uú]n )?riesgo',
    'oportunidad(es)? (que no (te|se) (puede|puedes) perder|imperdible)',
    'no (te|se) (lo )?pierda(s|n)?',
    'recomendaci[oó]n de compra', 'se[nñ]al de compra', 'consejo de compra',
    'mejor momento para (comprar|invertir)'
  ]::text[]);
$$;
