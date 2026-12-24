# Aurevia Horizon — déploiement de préproduction

Guide pas à pas pour publier le code de l'étape 7 sur un dépôt GitHub privé, le brancher à un projet Supabase de préproduction et le déployer sur Vercel avec Stripe (mode test), Resend et Upstash. Il se termine par 6 smoke-tests à faire avec de vrais comptes.

> Rappel produit : outil informatif, de suivi déclaratif et pédagogique. Aucun conseil en investissement personnalisé. Les totaux restent séparés par devise (EUR, USD, XOF).

Ordre conseillé : **0 → 1 → 2 → 3 → 4 → 5 → 6 → 7 → 8**. Rien ne fonctionne en ligne avant l'étape 4 (Vercel).

---

## 0. Avant de commencer : décisions à prendre

| Point | Pourquoi c'est bloquant |
|---|---|
| **Tâches planifiées** | Choix retenu : **planificateur externe** (cron-job.org). `vercel.json` ne déclare plus de tâches ; le projet se déploie donc sur l'offre gratuite Hobby. Voir §7 et `docs/planificateur-externe.md`. |
| **Projets Supabase** | L'offre gratuite limite chaque compte à 2 projets actifs. Mettre en pause ou supprimer un projet inutile, ou réutiliser un projet existant **vide**. |
| **Domaine d'envoi** | Resend exige un domaine vérifié (SPF, DKIM) pour écrire à de vraies adresses. Prévoir un sous-domaine, par exemple `mail.votre-domaine.fr`. |

---

## 1. GitHub : premier push

### 1.1 Créer le dépôt (une seule fois)
Sur github.com → **New repository** :
- nom : `aurevia-horizon` ;
- visibilité : **Private** ;
- **ne cochez rien** : ni README, ni `.gitignore`, ni licence (le dépôt doit être vide).

Ou, avec la CLI GitHub déjà connectée à votre compte :
```bash
gh repo create aurevia-horizon --private
```

### 1.2 Pousser le code
```bash
unzip aurevia-horizon-etape7-preprod.zip
cd aurevia-horizon

npm ci                # installe exactement les versions du package-lock.json
npm run typecheck
npm test              # 86 tests : doit afficher « fail 0 »

git init -b main
git add -A

# Contrôle avant commit : seul .env.example doit apparaître ici
git ls-files --cached | grep -E '(^|/)\.env' ; echo "---"
# Aucun fichier de clé, de dump ou d'archive ne doit apparaître ici (sortie vide attendue)
git ls-files --cached | grep -E '\.(pem|key|p12|dump|backup|zip|log)$|\.sql\.gz$' ; echo "--- fin du contrôle"

git commit -m "chore: initial commit aurevia-horizon etape 7 (fr/en/es)"
git remote add origin https://github.com/<VOTRE_COMPTE>/aurevia-horizon.git
git push -u origin main
```

> **Ne poussez jamais** `.env.local` ni aucune clé. `.gitignore` ignore tous les fichiers `.env*` sauf `.env.example`, ainsi que les clés (`*.pem`, `*.key`), les dumps (`*.dump`, `*.sql.gz`), les archives et les journaux. Le test `tests/preprod-hygiene.test.ts` échoue si un secret ou un fichier sensible apparaît dans l'arborescence.

---

## 2. Supabase : projet, migrations, seed

### 2.1 Créer le projet
Dashboard Supabase → **New project** :
- nom : `aurevia-horizon-staging` ;
- région : `eu-west-3` (Paris) ;
- mot de passe de base généré, conservé dans un gestionnaire de mots de passe (jamais dans le dépôt).

### 2.2 Appliquer les migrations, **dans cet ordre exact**
| # | Fichier | Contenu |
|---|---|---|
| 1 | `20261217000001_brique1_init.sql` | 10 tables, RLS, Stripe idempotent, journal d'audit en ajout seul |
| 2 | `20261217000002_brique2_catalog.sql` | catalogue, workflow éditorial, détecteur d'injonctions (fr) |
| 3 | `20261217000003_brique3_learning.sql` | onboarding, progression, quiz idempotents |
| 4 | `20261217000004_brique4_alerts.sql` | file d'alertes, anti-doublon, récapitulatif mensuel |
| 5 | `20261217000005_brique5_overlap.sql` | audit des compositions, totaux filtrés |
| 6 | `20261217000006_step6_paid_access.sql` | droits payants en base, alertes réservées aux comptes payants |
| 7 | `20261217000007_step7_i18n.sql` | `profiles.locale`, langue à l'envoi, détecteur fr/en/es |
| 8 | `20261223000008_reference_instruments.sql` | référentiel officiel (ETF zone euro, sources gratuites) |
| 9 | `20261223000009_reference_eu_brvm_pea.sql` | places européennes, BRVM, marquage PEA par l'admin |
| 10 | `20261223000010_reference_us_equities.sql` | actions US (liste SEC) |
| 11 | `20261224000011_learning_profile_agent.sql` | questionnaire de profil d'apprentissage, agent pédagogique (quota 10/jour en base, historique 30 jours) |
| 12 | `20261224000012_real_estate_projects.sql` | rubrique immobilier : projets repérés (brouillons, publication par un admin seulement, contrôle anti-injonction et risques obligatoires) |
| 13 | `20261224000013_intensive_program.sql` | formation intensive (24 cours, 1 par semaine) : démarrage et quiz réservés aux abonnés, déblocage hebdomadaire vérifié en base |

**Option A — CLI Supabase (recommandée)**
```bash
npx supabase login
npx supabase link --project-ref <REF_DU_PROJET>
npx supabase db push        # applique supabase/migrations/* dans l'ordre des numéros
```

**Option B — SQL Editor**
Ouvrez chaque fichier dans l'ordre du tableau, collez-le dans **SQL Editor**, puis exécutez. Ne sautez aucun fichier et n'en exécutez aucun deux fois.

> Ne lancez **jamais** `supabase/tests/00_supabase_stub.sql` sur Supabase : il simule localement des rôles et un schéma `auth` qui existent déjà sur Supabase.

### 2.3 Charger le seed de démonstration
Fiches marquées `is_demo = true` (7 fiches, 6 publiées). Le seed est rejouable (`on conflict do nothing`) et ne crée aucun compte.
- SQL Editor : collez `supabase/seed.sql` puis exécutez ;
- ou en ligne de commande : `psql "<CONNECTION_STRING>" -f supabase/seed.sql` (Dashboard → Connect → chaîne « Session pooler »).

### 2.4 Vérifier
Dans SQL Editor :
```sql
-- 10 tables, toutes avec RLS
select count(*) as tables, count(*) filter (where c.relrowsecurity) as rls_actives
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind = 'r';                 -- attendu : 10 | 10

-- Fonctions clés
select proname from pg_proc where pronamespace = 'public'::regnamespace and proname in (
  'profile_has_paid_access','has_paid_access','admin_save_asset','admin_set_asset_status',
  'admin_set_user_role','claim_alert_batch','complete_alert_batch','enqueue_monthly_digests',
  'enqueue_daily_briefs','contains_prescriptive_language','asset_publication_errors')
order by 1;                                                     -- attendu : 11 lignes

-- Langue limitée à fr / en / es (ou NULL)
select pg_get_constraintdef(oid) from pg_constraint where conname = 'profiles_locale_chk';

-- Détecteur trilingue
select public.contains_prescriptive_language('Buy now, guaranteed return') as en,
       public.contains_prescriptive_language('Compre ya, rentabilidad garantizada') as es,
       public.contains_prescriptive_language('Investir comporte un risque de perte en capital') as fr_sobre;
                                                                -- attendu : true | true | false

-- Seed
select count(*) as fiches, bool_and(is_demo) as toutes_demo,
       count(*) filter (where published_status = 'published') as publiees
from public.assets;                                             -- attendu : 7 | true | 6
```
Puis **Advisors → Security** : aucune alerte « RLS disabled » ne doit apparaître.

### 2.5 Promouvoir le premier administrateur
1. Le futur admin se connecte une fois sur l'application (son profil est créé à l'inscription).
2. Ouvrez `supabase/scripts/promote-first-admin.sql`, remplacez **uniquement** l'adresse e-mail, puis exécutez-le dans SQL Editor.

Le script refuse de s'exécuter si un admin existe déjà, ou si l'adresse ne correspond pas à exactement un compte. Il écrit une ligne `user.role_bootstrap` dans `admin_audit_logs`. Les admins suivants se nomment depuis l'application (`admin_set_user_role`, tracé dans le journal d'audit).

Forme minimale, si vous préférez une seule commande :
```sql
do $$
declare v_id uuid;
begin
  if exists (select 1 from public.profiles where role = 'admin') then
    raise exception 'Un administrateur existe déjà';
  end if;
  select p.id into strict v_id
    from public.profiles p join auth.users u on u.id = p.id
   where lower(u.email) = lower('vous@exemple.com');   -- <-- votre adresse
  update public.profiles set role = 'admin' where id = v_id;
  insert into public.admin_audit_logs (admin_id, action, target_type, target_id, payload_json)
  values ('00000000-0000-0000-0000-000000000000', 'user.role_bootstrap', 'profile', v_id::text,
          '{"to":"admin","via":"sql_editor"}');
end $$;
```

### 2.6 Authentification (Dashboard → Authentication)
- **URL Configuration** :
  - Site URL : `https://<domaine-preprod>` ;
  - Redirect URLs : `https://<domaine-preprod>/auth/callback`, `http://localhost:3000/auth/callback` et, si vous utilisez les aperçus Vercel, `https://*-<votre-equipe>.vercel.app/auth/callback`.
- **SMTP personnalisé** (Settings → SMTP) : obligatoire au-delà de quelques e-mails par heure. Avec Resend : hôte `smtp.resend.com`, port `465`, utilisateur `resend`, mot de passe = une clé API Resend dédiée à l'envoi, expéditeur sur votre domaine vérifié.
- **Clés JWT asymétriques** (Settings → JWT Keys), si votre offre le propose : migrez vers une clé de signature asymétrique (ES256 ou RS256). L'application vérifie la session avec `auth.getClaims()`, qui sait vérifier ces clés sans aller-retour réseau. Faites la rotation **avant** d'ouvrir la préproduction à des testeurs, car elle invalide les sessions existantes.
- **Modèle d'e-mail « Magic Link »** dans la langue du visiteur : l'application transmet `locale` (`fr`, `en` ou `es`) dans les métadonnées à l'inscription. Le lien ci-dessous utilise `token_hash`, que `/auth/callback` sait vérifier ; il fonctionne même si le lien est ouvert sur un autre appareil.

Sujet : `Votre lien de connexion · Your sign-in link · Su enlace de acceso`

```html
{{ if eq .Data.locale "en" }}
  <h2>Sign in to Aurevia Horizon</h2>
  <p>Click the link below to sign in. It can be used only once and expires shortly.</p>
  <p><a href="{{ .RedirectTo }}&token_hash={{ .TokenHash }}&type=email">Sign in</a></p>
  <p>If you did not request this email, you can ignore it.</p>
{{ else if eq .Data.locale "es" }}
  <h2>Inicie sesión en Aurevia Horizon</h2>
  <p>Haga clic en el enlace para iniciar sesión. Solo puede usarse una vez y caduca en poco tiempo.</p>
  <p><a href="{{ .RedirectTo }}&token_hash={{ .TokenHash }}&type=email">Iniciar sesión</a></p>
  <p>Si no ha solicitado este correo, puede ignorarlo.</p>
{{ else }}
  <h2>Connexion à Aurevia Horizon</h2>
  <p>Cliquez sur le lien ci-dessous pour vous connecter. Il n'est utilisable qu'une fois et expire rapidement.</p>
  <p><a href="{{ .RedirectTo }}&token_hash={{ .TokenHash }}&type=email">Me connecter</a></p>
  <p>Si vous n'êtes pas à l'origine de cette demande, ignorez ce message.</p>
{{ end }}
```

Ce modèle suppose que l'application envoie toujours un `redirectTo` du type `…/auth/callback?next=…` ; c'est le cas, d'où le `&` et non `?`. Testez-le à l'étape 8, scénario 1.

Limite connue : `.Data.locale` vient des métadonnées d'**inscription**. Pour un compte déjà créé, Supabase garde la langue de l'inscription, et non la langue choisie ensuite dans `/account`. Les e-mails de l'application (alertes, récapitulatifs), eux, suivent toujours `profiles.locale`.

---

## 3. Upstash Redis
1. console.upstash.com → **Create database** → région `eu-west-1` (Irlande) ou la plus proche de la région Vercel choisie.
2. Onglet **REST API** : copiez `UPSTASH_REDIS_REST_URL` et `UPSTASH_REDIS_REST_TOKEN` (le jeton complet, **pas** le jeton en lecture seule).
3. Sans Upstash, l'application tourne avec un cache mémoire **local à chaque instance** : la limitation de débit et l'anti-doublon des envois deviennent alors non fiables. Upstash est obligatoire dès que plus d'une personne teste.

---

## 4. Vercel
1. vercel.com → **Add New → Project** → importez le dépôt GitHub `aurevia-horizon`. Le framework (Next.js) est détecté automatiquement ; gardez les réglages par défaut.
2. **Settings → Functions** : région `cdg1` (Paris), proche de Supabase `eu-west-3`.
3. **Settings → Environment Variables** (environnements *Preview* et *Production*) : voir le tableau ci-dessous.
4. Déployez, puis notez l'URL. Reportez-la dans `NEXT_PUBLIC_APP_URL` et dans Supabase Auth (§2.6), puis **redéployez** : les variables `NEXT_PUBLIC_*` sont figées au moment du build.

| Variable | Valeur | Secret |
|---|---|---|
| `NEXT_PUBLIC_APP_URL` | `https://<domaine-preprod>` (sans `/` final) | non |
| `NEXT_PUBLIC_APP_NAME` | `Aurevia Horizon` | non |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Settings → API → Project URL | non |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | clé `anon` ou `sb_publishable_…` | non (protégée par la RLS) |
| `SUPABASE_SERVICE_ROLE_KEY` | clé `service_role` ou `sb_secret_…` | **oui** — jamais côté client |
| `STRIPE_SECRET_KEY` | `sk_test_…` | **oui** |
| `STRIPE_WEBHOOK_SECRET` | `whsec_…` (§5) | **oui** |
| `STRIPE_PRICE_INVESTOR_MONTHLY` / `_YEARLY` | `price_…` | non |
| `STRIPE_PRICE_PRO_MONTHLY` / `_YEARLY` | `price_…` | non |
| `EMAIL_PROVIDER` | `resend` | non |
| `RESEND_API_KEY` | `re_…` (droit « Sending access » suffit) | **oui** |
| `EMAIL_FROM` | `Aurevia Horizon <alertes@mail.votre-domaine.fr>` | non |
| `EMAIL_WEBHOOK_SECRET` | `whsec_…` du webhook Resend (§6) | **oui** |
| `EMAIL_UNSUBSCRIBE_SECRET` | `openssl rand -base64 48` | **oui** |
| `ALERTS_BATCH_SIZE` | `50` | non |
| `ALERTS_RATE_PER_SECOND` | `8` (sous la limite Resend de 10/s par défaut) | non |
| `UPSTASH_REDIS_REST_URL` / `_TOKEN` | §3 | **oui** (jeton) |
| `CRON_SECRET` | `openssl rand -base64 48` | **oui** |
| `MARKET_*_PROVIDER` | `none` (seule valeur disponible aujourd'hui) | non |
| `SENTRY_ENVIRONMENT` | `preview` | non |

Variables présentes dans `.env.example` mais **non lues** par le code actuel : `MARKET_*_API_KEY`, `SENTRY_DSN` (le SDK Sentry n'est pas installé ; les erreurs vont dans les logs Vercel, données personnelles masquées) et `AI_PROVIDER` / `AI_API_KEY`. Laissez-les vides.

**Agent pédagogique (Vercel AI Gateway)** : aucune variable à créer. Sur Vercel, l'appel est authentifié automatiquement (jeton OIDC du déploiement). Prérequis : une carte bancaire enregistrée dans Vercel → **AI Gateway** (obligatoire même pour le crédit gratuit), et de préférence un **budget mensuel plafonné**. Modèle : `anthropic/claude-haiku-5.5` (`src/lib/agent/config.ts`). Plafonds : 10 questions par membre et par jour, 1 000 questions par jour au total (fonction `agent_reserve_message`, migration 011). Ne créez pas de variable `AI_GATEWAY_API_KEY` : si elle existe, elle remplace l'authentification OIDC.

**Robot immobilier** (`/api/cron/realestate-scan`, ou bouton « Chercher maintenant » dans `/admin/immobilier`) : lit les pages publiques de Bricks.co et Tantiem en respectant leur robots.txt, au plus 2 nouveaux projets par plateforme et par passage, et crée uniquement des **brouillons** à relire. Rien n'est publié sans validation d'un admin. Il utilise le même AI Gateway que l'agent (crédit payant requis pour les modèles Claude) et n'est pas planifié dans `vercel.json`.

Garde-fou : au démarrage, l'application s'arrête si une variable `NEXT_PUBLIC_*` porte un nom de secret (`SECRET`, `SERVICE_ROLE`, `TOKEN`, `API_KEY`, `WEBHOOK`).

---

## 5. Stripe (mode test)
1. Dashboard Stripe en mode **Test** → **Product catalog** :
   - produit « Aurevia Horizon » avec 2 prix récurrents TTC : 12,99 €/mois et 142,89 €/an (un mois offert) ; les anciens prix 9,99 €/119,88 € restent reconnus via `STRIPE_PRICE_INVESTOR_LEGACY` (identifiants séparés par des virgules) (offre unique ; `STRIPE_PRICE_PRO_*` ne sert plus) ;
   - copiez les 4 identifiants `price_…` dans Vercel.
2. **Developers → Webhooks → Add endpoint** :
   - URL : `https://<domaine-preprod>/api/webhooks/stripe` ;
   - événements : `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`, `customer.subscription.paused`, `customer.subscription.resumed` ;
   - copiez le **Signing secret** (`whsec_…`) dans `STRIPE_WEBHOOK_SECRET`.
3. **Settings → Billing → Customer portal** :
   - activez le portail ;
   - autorisez « mettre à jour le moyen de paiement », « annuler l'abonnement » et, si souhaité, « changer de formule » entre les 4 prix ;
   - Return URL : `https://<domaine-preprod>/account`.
4. **Settings → Billing → Subscriptions and emails → Manage failed payments** : choisissez le statut final après les relances (`canceled` ou `unpaid`). Les deux repassent le compte au plan gratuit ; `past_due` garde l'accès pendant les relances.
5. Contrôle sans paiement :
   ```bash
   curl -s -o /dev/null -w "%{http_code}\n" -X POST https://<domaine-preprod>/api/webhooks/stripe
   ```
   Attendu : `400` (signature absente). Un `500` signale une variable manquante.

Le plan n'est **jamais** modifié par le navigateur : seul le webhook signé (et la réconciliation horaire) l'écrit en base, après relecture de l'abonnement auprès de l'API Stripe.

---

## 6. Resend
1. resend.com → **Domains → Add domain** (`mail.votre-domaine.fr`) :
   - ajoutez chez votre registraire les enregistrements DNS affichés : SPF (TXT), DKIM (CNAME ou TXT) et MX de retour ;
   - attendez le statut **Verified** ;
   - ajoutez un enregistrement **DMARC** : `_dmarc.mail.votre-domaine.fr TXT "v=DMARC1; p=none; rua=mailto:dmarc@votre-domaine.fr"` (passer à `p=quarantine` après quelques semaines sans anomalie).
2. **API Keys** : une clé « Sending access » limitée au domaine, à mettre dans `RESEND_API_KEY`. Si vous configurez le SMTP Supabase avec Resend, créez-lui une **autre** clé.
3. **Webhooks → Add endpoint** :
   - URL : `https://<domaine-preprod>/api/webhooks/email` ;
   - événements : `email.bounced`, `email.complained` ;
   - copiez le **Signing secret** dans `EMAIL_WEBHOOK_SECRET`.
4. Contrôle :
   ```bash
   curl -s -o /dev/null -w "%{http_code}\n" -X POST https://<domaine-preprod>/api/webhooks/email
   ```
   Attendu : `400` (signature absente).

Sans `EMAIL_PROVIDER`, l'application utilise un adaptateur « console » : aucun e-mail réel n'est envoyé, et seule une adresse masquée apparaît dans les logs.

---

## 7. Tâches planifiées (planificateur externe)
Les 5 tâches (`alerts-dispatch` toutes les 5 min, `alerts-plan` et `stripe-reconcile` toutes les heures, `market-sync` toutes les 6 h, `cleanup` chaque jour) sont appelées par **cron-job.org**, en méthode `GET`, avec l'en-tête `Authorization: Bearer <CRON_SECRET>`. Pas à pas complet, fréquences exactes et limites : **`docs/planificateur-externe.md`**.

Contrôle manuel d'une tâche :
```bash
curl -s -H "Authorization: Bearer $CRON_SECRET" https://<domaine-preprod>/api/cron/alerts-dispatch
# sans l'en-tête : 401 attendu
```

---

## 8. Smoke-tests E2E (6 scénarios, vrais comptes)

Préparez 3 adresses de test : `free@…`, `payant@…` et `admin@…` (l'adresse promue au §2.5). Cartes Stripe de test : `4242 4242 4242 4242` (réussit) et `4000 0000 0000 0341` (s'enregistre, puis tout prélèvement échoue).

### Scénario 1 — Compte gratuit, formation et langue
- [ ] Déconnecté, navigateur en espagnol : `/glossaire` s'affiche en espagnol (`<html lang="es">`).
- [ ] Cliquez sur **EN** dans l'en-tête : l'interface passe en anglais.
- [ ] Connexion de `free@` : l'e-mail de connexion est en anglais si vous avez appliqué le modèle du §2.6.
- [ ] Dans SQL Editor, `select locale from profiles` pour ce compte renvoie `en`.
- [ ] `/onboarding` → « Parcours complet » : l'e-mail de bienvenue arrive dans la langue du profil, au plus tard 5 minutes après (tâche `alerts-dispatch`).
- [ ] Les 8 cours et leurs quiz sont accessibles. Un quiz réussi à 2/3 ou mieux valide le cours. Avant l'envoi, la bonne réponse ne figure pas dans le code de la page.
- [ ] `/journal` et `/overlap` redirigent vers `/upgrade`, sans erreur ni boucle.
- [ ] Sur une fiche, le dossier complet est remplacé par l'encart « offre payante ».
- [ ] `/account` → **ES** : `profiles.locale = 'es'`.

### Scénario 2 — Passage direct au payant
- [ ] Avec `payant@` (aucun cours terminé) : `/upgrade` → « Mensuel · 12,99 € / mois » → Stripe Checkout → carte `4242…`.
- [ ] Retour sur `/upgrade?checkout=success` ; après quelques secondes, `/account` affiche « Abonnement · Actif ».
- [ ] Stripe → Webhooks : réponse `200` pour `checkout.session.completed` et `customer.subscription.created`.
- [ ] Créez une ligne de journal EUR, une ligne USD et une ligne XOF : 3 totaux distincts apparaissent, jamais additionnés entre eux.
- [ ] `/overlap` compare 2 ETF de démonstration :
  - « Données disponibles » pour les deux ETF à composition complète ;
  - « ≥ x % » (partiel) avec l'ETF dont seules les principales positions sont publiées ;
  - « Indisponible » et « — » avec l'ETF sans composition, jamais `NaN` ni `0 %`.

### Scénario 3 — Paiement en échec (`past_due`) → Customer Portal
- [ ] `/account` → « Gérer mon abonnement » → portail Stripe → remplacez la carte par `4000 0000 0000 0341`.
- [ ] Dashboard Stripe → l'abonnement → « Update subscription » → **Reset billing cycle** (ou « Bill now ») : la facture échoue et l'abonnement passe en `past_due`.
- [ ] L'application affiche le bandeau « Paiement en échec » ; le Journal reste modifiable.
- [ ] Le bouton « Mettre à jour ma carte » ouvre le portail ; avec `4242…`, la facture est réglée et le statut revient à `active`.

### Scénario 4 — Résiliation : retour au plan gratuit sans perte du Journal, alerte en attente annulée
- [ ] Préparez une alerte en attente (SQL Editor, en remplaçant l'UUID du compte payant) :
  ```sql
  select public.enqueue_alert('<UUID_PAYANT>', 'smoke:plan_free:1', 'daily_brief', 'email',
                              '{"smoke": true}'::jsonb);
  ```
- [ ] Dashboard Stripe → l'abonnement → **Cancel subscription → Immediately**. Le webhook `customer.subscription.deleted` répond `200`.
- [ ] `/account` affiche « Gratuit », avec la mention « journal conservé, non modifiable ».
- [ ] `/journal` redirige vers `/upgrade`, qui annonce « N ligne(s) conservée(s) ».
- [ ] Dans SQL Editor, les lignes existent toujours :
  ```sql
  select count(*) from investment_journal_entries where user_id = '<UUID_PAYANT>';
  ```
- [ ] Déclenchez l'envoi :
  ```bash
  curl -s -H "Authorization: Bearer $CRON_SECRET" https://<domaine-preprod>/api/cron/alerts-dispatch
  ```
- [ ] Vérifiez l'annulation : la requête suivante renvoie `cancelled`.
  ```sql
  select status, last_error from alerts_log where dedup_key = 'smoke:plan_free:1';
  ```
  Limite connue : le motif `plan_free` est calculé par l'application, mais `complete_alert_batch()` (migration 004) ne l'enregistre pas pour une alerte annulée. `last_error` reste donc vide. Une correction est proposée séparément ; elle n'est pas appliquée.
- [ ] Ré-abonnez-vous depuis `/upgrade` : les lignes redeviennent modifiables, intactes.

### Scénario 5 — Envoi réel Resend et désabonnement `POST`
- [ ] Compte payant, ligne réglée sur « Événements uniquement » ; l'admin passe la fiche concernée en « Suspendu » dans `/admin/assets`.
- [ ] Au plus tard 5 minutes après : l'e-mail d'événement arrive, dans la langue du profil.
- [ ] Dans « Afficher l'original » de l'e-mail, les en-têtes `List-Unsubscribe` et `List-Unsubscribe-Post: List-Unsubscribe=One-Click` sont présents.
- [ ] Resend → Emails : statut `delivered`.
- [ ] Anti-doublon (SQL Editor) : exécutez **deux fois** la commande ci-dessous. Le 1er appel renvoie `created`, le 2e `skipped_duplicate` ; une seule ligne existe et `duplicate_hits = 1`.
  ```sql
  select public.enqueue_alert('<UUID_PAYANT>', 'smoke:dedup:1', 'daily_brief', 'in_app', '{"smoke": true}'::jsonb);
  select count(*), max(duplicate_hits) from alerts_log where dedup_key = 'smoke:dedup:1';
  ```
  (Canal `in_app` : aucun e-mail réel n'est envoyé par ce contrôle.) Chaque modification d'une fiche crée, elle, un nouvel événement daté : deux modifications distinctes donnent bien deux e-mails.
- [ ] Lien « Ne plus recevoir ces e-mails » → page de confirmation (dans la langue de l'e-mail) → **Confirmer** → « C'est fait ». Dans SQL Editor, `email_alerts_opt_out = true` pour ce compte.
- [ ] Le désabonnement exige un POST : la commande suivante doit renvoyer `405`.
  ```bash
  curl -s -o /dev/null -w "%{http_code}\n" "https://<domaine-preprod>/api/email/unsubscribe?u=x&t=y"
  ```
- [ ] Un lien falsifié (jeton modifié) est refusé.

### Scénario 6 — Droits administrateur et blocage des injonctions
- [ ] `admin@`, sans abonnement Stripe, accède à `/admin`, au Journal et au dossier complet des fiches.
- [ ] `/admin/assets` → une fiche brouillon → thèse « Strong buy, guaranteed returns. » → passage en relecture ou publication **refusé** (termes injonctifs).
- [ ] Même test en espagnol, « Compre ya, rentabilidad garantizada. » → **refusé**.
- [ ] Une rédaction sobre et sourcée est acceptée ; la publication apparaît dans `/admin/audit`.
- [ ] Le journal d'audit est en ajout seul : dans SQL Editor, la commande suivante doit échouer avec `AUREVIA_AUDIT_APPEND_ONLY`.
  ```sql
  update public.admin_audit_logs set action = 'x.y' where id = (select max(id) from public.admin_audit_logs);
  ```
- [ ] Le compte `free@` qui ouvre `/admin` reçoit un 404, jamais la page d'administration.

### Après les tests
Supprimez les comptes de test depuis Authentication → Users si nécessaire. Le journal d'audit, lui, ne se supprime pas : c'est voulu.

---

## 9. Ce qui n'est pas couvert par ce guide
- Fournisseurs réels de données de marché : seul `none` existe ; les fiches affichent « En attente de publication ».
- Supervision Sentry : le SDK n'est pas installé.
- Relecture des traductions en / es par des locuteurs natifs.
- Les tests SQL `supabase/tests/10…70` créent et suppriment des comptes et des données de test : lancez-les sur une base locale (`npm run test:db`) ou un projet jetable, **pas** sur la préproduction partagée.


## Stripe en mode réel (préparé le 24/12/2026, non branché)

Produit et prix créés en mode réel, à utiliser seulement au lancement (l'appli reste en mode test d'ici là) :

| Élément | Identifiant | Variable Vercel à mettre à jour au lancement |
|---|---|---|
| Produit « Aurevia Horizon » | `prod_VrolkJNzaywr9s` | — |
| Mensuel 12,99 € TTC | `price_1Uq58FLcvFKHrbkibbf9zfBH` | `STRIPE_PRICE_INVESTOR_MONTHLY` |
| Annuel 142,89 € TTC (1 mois offert) | `price_1Uq58FLcvFKHrbkil9YFc08m` | `STRIPE_PRICE_INVESTOR_YEARLY` |

Au lancement il faudra aussi, en mode réel : la clé secrète live (`STRIPE_SECRET_KEY`), un nouveau webhook et son secret (`STRIPE_WEBHOOK_SECRET`), et vider `STRIPE_PRICE_INVESTOR_LEGACY` (identifiants de test).
