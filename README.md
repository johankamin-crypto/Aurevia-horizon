# Aurevia Horizon — Briques 1 à 5, étape 6 (offre payante, droits) et étape 7 (socle multilingue fr / en / es)

Application **unique** Next.js 16 (App Router) + TypeScript + Tailwind CSS 4 + Supabase/PostgreSQL.
Espace membre et administration interne dans la même app, rôles vérifiés **côté serveur et en base (RLS)**.

> Outil strictement informatif, de suivi déclaratif et d'éducation financière. Aucun conseil en investissement personnalisé.

## Démarrage

```bash
npm install
cp .env.example .env.local          # renseigner Supabase, puis Stripe/Resend/Upstash
supabase db push                    # applique supabase/migrations/* (Briques 1 à 5, étapes 6 et 7, dans l'ordre)
psql "$DATABASE_URL" -f supabase/seed.sql   # données DÉMO (is_demo = true) — jamais en prod
npm run dev
```

Promouvoir le premier admin (SQL, une seule fois) :

```sql
update public.profiles set role = 'admin' where id = '<uuid de auth.users>';
```

Stripe en local : `stripe listen --forward-to localhost:3000/api/webhooks/stripe`, puis copier le `whsec_…` dans `STRIPE_WEBHOOK_SECRET`.
Configurer le **Customer Portal** dans le dashboard Stripe (plans autorisés, résiliation).

## Vérifications incluses

| Commande | Ce qui est vérifié |
|---|---|
| `npm run test:db` | Migrations + seed + **194 assertions** sur un vrai PostgreSQL 16 (RLS, liste blanche des colonnes, append-only, idempotence webhook, désordre Stripe, `past_due`, workflow éditorial, langage prescriptif, transitions de signalements, onboarding, progression de quiz idempotente, planification des alertes par fuseau, file d'envoi, exclusions e-mail, traçabilité des compositions, totaux filtrés par devise, droits payants en base, `past_due`, retour en free avec données conservées, admin sans abonnement, alertes réservées aux comptes payants, langue du profil, liste blanche, langue renvoyée à l'envoi, détecteur d'injonctions fr/en/es) |
| `npm test` | 86 tests : hygiène avant push (variables d'environnement, .gitignore, secrets, ordre des migrations, script admin), complétude fr/en/es (dictionnaires, 8 cours, quiz, glossaire, e-mails), absence de termes injonctifs dans les 3 langues, résolution de la langue, e-mails localisés, matrice des droits (plans × statuts × admin), redirections sans boucle, routes protégées, filtres avancés, garde d'envoi des alertes, totaux par devise, affichage sans NaN, fuseaux, bornes 1–28, filtres du catalogue, ISIN, saisie admin, langage prescriptif, 8 cours et quiz, gabarits d'e-mails, liens de désabonnement, calcul d'overlap, filtres catalogue/journal |
| `npm run typecheck` / `npm run build` | TypeScript strict + build de production |

## Arborescence

```
supabase/
  migrations/20261217000001_brique1_init.sql   10 tables, contraintes, index, RLS, fonctions
  migrations/20261217000002_brique2_catalog.sql   vocabulaires, colonnes fiches, workflow éditorial audité
  migrations/20261217000003_brique3_learning.sql  onboarding, quiz express, progression idempotente
  migrations/20261217000004_brique4_alerts.sql    file d'alertes, rituel mensuel par fuseau, exclusions e-mail
  migrations/20261217000005_brique5_overlap.sql   audit des compositions, totaux du journal filtrés
  seed.sql                                     données [DÉMO], aucun chiffre réel
  tests/                                       stub Supabase + tests de sécurité SQL
src/
  proxy.ts                                     rafraîchissement session + redirection zones privées
  lib/env.server.ts | env.public.ts            secrets serveur (server-only) vs variables publiques
  lib/supabase/{server,admin}.ts               client RLS (défaut) / service role (webhooks, cron)
  lib/auth/session.ts                          requireUser, requireAdmin, requireTier, effectiveTier
  lib/stripe/{server,plans,sync}.ts            client, mapping prix→plan, synchro relue depuis Stripe
  lib/connectors/
    redis.ts        Upstash REST (fallback mémoire en dev)
    cache.ts        cache partagé + anti-stampede
    rate-limit.ts   fenêtre fixe INCR/EXPIRE NX
    email.ts        Resend (+ Brevo/Postmark prévus), liste de suppression hachée
    market-data.ts  interfaces ETF EU / actions / BRVM (aucun chiffre inventé)
    queue.ts        contrat de file d'attente (Brique 4)
    monitoring.ts   logs structurés masqués, prêt pour Sentry
  lib/domain/       enums, schémas zod (liste blanche), montants, dates, totaux
  app/
    (member)/assets           catalogue filtré et paginé (cache 5 min) + fiche 2 niveaux /assets/[id]
    (member)/learn            8 cours + quiz (/learn/[slug]) ; onboarding/ (3 portes d'entrée) ; glossaire/ (public)
    (member)/journal          liste paginée + totaux EUR/USD/XOF, création, édition, révisions paginées
    (member)/account          plan, Checkout, Customer Portal, préférences
    admin/                    tableau de bord, fiches (/admin/assets), signalements, flux Stripe, audit (lecture seule)
    api/webhooks/stripe       signature vérifiée + idempotence event.id
    api/webhooks/email        rebonds/plaintes (signature Svix)
    api/cron/[job]            cleanup, stripe-reconcile, market-sync, monthly-digest
```

## Modèle de sécurité (résumé)

1. **Base** : RLS sur les 10 tables ; `anon` n'a accès à rien ; `authenticated` reçoit des **GRANT par colonne** (impossible d'écrire `role`, `subscription_*`, `stripe_*`, `effective_level`, `user_id`) ; trigger de défense en profondeur sur `profiles`.
2. **Écritures sensibles** via fonctions `SECURITY DEFINER` à `search_path` vide, `EXECUTE` révoqué puis ré-accordé au strict nécessaire (`claim_billing_event`, `apply_stripe_subscription` : service_role uniquement).
3. **Audit** : `admin_audit_logs` sans FK, `UPDATE/DELETE/TRUNCATE` révoqués à tous les rôles + triggers bloquants ; les actions admin écrivent l'audit dans la **même transaction**.
4. **Admin** ne lit pas les journaux personnels des membres (moindre privilège).
5. **App** : chaque page et action re-vérifie la session/le rôle ; validation zod en liste blanche ; messages d'erreur base jamais exposés.

## Brique 2 — points clés

- **Workflow éditorial** : `draft → review → published → archived` (+ retours `review → draft`, `published → review`, `archived → draft`). Écriture uniquement via `admin_save_asset()` / `admin_set_asset_status()` : contrôle `is_admin()`, prérequis de publication et audit dans la même transaction.
- **Prérequis de publication** (en base) : source https valide, `data_as_of` non future, `liquidity_tier`, au moins un risque, aucun terme injonctif. Une fiche publiée ne peut pas être modifiée en cassant ces règles.
- **Cache** : espace `catalog` versionné ; chaque enregistrement ou changement de statut incrémente la version (invalidation immédiate des pages filtrées, fiches et options du journal).
- **Signalements** : `open → in_review → resolved / dismissed` (+ réouverture), lien vers la fiche admin et la vue membre.
- **Stripe `past_due`** : accès conservé + bandeau avec bouton Customer Portal ; `unpaid`, `canceled`, `paused` ⇒ retour en `free`.

## Brique 3 — points clés

- **Onboarding** `/onboarding` : parcours complet, quiz express (4 questions) ou accès direct ; choix modifiable, jamais bloquant. Le niveau ressenti (`self_declared_level`) reste distinct des résultats validés (`learning_progress`, `effective_level`).
- **Cours** `/learn/[slug]` : contenu statique versionné (`src/lib/learn/*.data.ts`), servi depuis la mémoire du serveur ; correction des quiz côté serveur uniquement (`server-only`), réponses absentes du code envoyé au navigateur (vérifié sur le build).
- **Progression** : `record_quiz_attempt()` (service_role) — UPSERT atomique, idempotent sur l'identifiant de tentative, meilleur score jamais dégradé.
- **Glossaire** `/glossaire` : public, lié depuis chaque cours et quiz.

## Brique 4 — points clés

- **Tâches planifiées** (`vercel.json`) : `alerts-plan` toutes les heures (récapitulatifs mensuels et briefs dus, calculés en base dans le fuseau de chaque membre), `alerts-dispatch` toutes les 5 min (envoi par sous-lots, `FOR UPDATE SKIP LOCKED`, 8 e-mails/s, clé d'idempotence Resend `alert-<id>`).
- **Rituel mensuel** : fenêtre 24–48 h avant le jour habituel (heure locale) ; toutes les lignes dont la date tombe dans les 7 jours suivants sont regroupées en un seul message ; une ligne n'est jamais rappelée deux fois pour la même date, même après un changement de fuseau.
- **Statuts** : `pending → processing → sent` ; échecs relancés (5, 10, 20, 40 min) jusqu'à 5 tentatives ; `processing` bloqué > 10 min repris ; `suppressed`, `cancelled`, `skipped_duplicate`.
- **E-mails** : bienvenue (choix d'onboarding), récapitulatif mensuel, brief quotidien, événements de fiche (mode « événements uniquement »). Désabonnement en un clic signé (RFC 8058), exclusions rebonds/plaintes persistées en base.
- **Admin** `/admin/alerts` : agrégats uniquement (aucun membre, aucune adresse).
- **Production** : renseigner `RESEND_API_KEY`, `EMAIL_FROM` (domaine vérifié SPF/DKIM/DMARC), `EMAIL_WEBHOOK_SECRET` (webhook Resend `email.bounced` / `email.complained` vers `/api/webhooks/email`), `EMAIL_UNSUBSCRIBE_SECRET`, Upstash ; crons toutes les 5 min = offre Vercel payante.

## Brique 5 — points clés

- **Vérificateur d'overlap** `/overlap` : 2 à 6 ETF (catalogue ou « ETF de mon journal »), recouvrement = Σ min(poids) sur les positions communes, statut par ETF et par paire (`données disponibles`, `partiel / date à vérifier`, `indisponible`), dates de référence affichées. Calcul pur (`src/lib/overlap/compute.ts`), résultat mis en cache sous une clé triée + empreinte des données, invalidé à chaque action admin.
- **Filtres** : catalogue (recherche nom/ISIN/ticker non mise en cache et limitée en débit, réplication, distribution, fraîcheur) ; journal (statut, enveloppe, horizon, devise) avec totaux filtrés toujours par devise.
- **Traçabilité** : toute modification de composition écrit `asset.composition_update` dans l'audit (admin ou acteur « système »).

Contrôles anti-code fantôme : `docs/controle-anti-code-fantome.md` (Brique 1) puis `-brique2.md` à `-brique5.md`.

## Étape 6 — formation gratuite, offre payante, droits

- **Règle unique** (TypeScript `src/lib/auth/entitlements.ts` = SQL `profile_has_paid_access()`) : accès payant si admin, ou abonné (plan interne `investor`, `pro` conservé pour compatibilité) en `active`, `trialing` ou `past_due`. Tout le reste = plan gratuit.
- **Gratuit en permanence** : 8 cours, quiz, progression, glossaire, onboarding, catalogue (filtres de base + synthèse), signalements. Aucune garde de plan sur ces routes (vérifié par test).
- **Payant** : filtres avancés du catalogue, dossier complet (niveau 2), Journal et révisions, overlap, alertes e-mail.
- **Serveur** : `requireFeature(feature, next)` sur les pages, `checkFeature()` dans les server actions, `requireTier()` pour un plan minimal. Sans droit → `/upgrade?feature=…&next=…` (accessible à tout membre connecté, ne redirige jamais automatiquement : aucune boucle).
- **Base** (migration `20261217000006_step6_paid_access.sql`, justifiée : un jeton Supabase permet d'appeler l'API sans passer par l'app) : politiques RLS **restrictives** ajoutées (écriture journal/révisions, lecture des dossiers) ; planificateur, événements et `claim_alert_batch(entitled)` filtrés par plan. Lecture et suppression de ses données restent possibles en free.
- **Passage direct au payant** : `/upgrade` (offre unique : 9,99 €/mois ou 119,88 €/an, Stripe Checkout) depuis la formation, l'onboarding et `/account`, sans terminer les cours. Les prix affichés doivent correspondre aux prix Stripe.
- **Repassage en free** : données conservées, non modifiables, alertes suspendues ; suppression volontaire possible depuis `/upgrade`.

## Étape 7 — socle multilingue fr / en / es

- **Langue** : `profiles.locale` (`fr` | `en` | `es`, NULL = non choisie). Résolution par requête : profil > cookie `ah_locale` > `Accept-Language` > `fr` (`src/lib/i18n/config.ts`, `server.ts`).
- **Sélecteur** FR / EN / ES dans l'en-tête (visiteurs compris) et dans `/account` → server action `setLocale` (liste blanche, cookie httpOnly, profil mis à jour par le client du membre).
- **Interface** : dictionnaires par espace (`src/lib/i18n/messages/*.ts`), fr / en / es côte à côte, clés vérifiées à la compilation. Messages des server actions traduits à l'affichage (`phrases.ts`). L'administration interne reste en français.
- **Formation** : 8 cours, quiz, quiz express, glossaire traduits (`src/lib/learn/i18n/`) ; seuls les textes changent, jamais les identifiants ni la correction.
- **Fiches** : contenu éditorial en base affiché tel quel, avec la mention « Contenu disponible en français uniquement » et l'attribut `lang="fr"`.
- **E-mails** : bienvenue, récapitulatif mensuel, brief, événements dans la langue du profil (`claim_alert_batch` renvoie `locale`, repli `fr`).
- **Migration** `20261217000007_step7_i18n.sql` (justifiée : les crons d'e-mails n'ont ni cookie ni navigateur ; le détecteur d'injonctions ne couvrait que le français).

## Déploiement de préproduction

Voir **[docs/deploiement-preprod.md](docs/deploiement-preprod.md)** : premier push GitHub, Supabase (7 migrations, seed, Auth, modèle d'e-mail par langue), promotion du premier admin (`supabase/scripts/promote-first-admin.sql`), Vercel, Upstash, Stripe test, Resend, tâches planifiées et 6 smoke-tests E2E.
