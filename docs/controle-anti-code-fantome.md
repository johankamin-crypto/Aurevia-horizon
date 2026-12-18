# Contrôle anti-code fantôme — Brique 1

## 1. Réellement implémenté et branché en base

- **Migration SQL** : 10 tables aux noms exacts, CHECK, UNIQUE (`provider_event_id`, `(user_id, course_code)`, `(dedup_key, user_id, channel)`, anti-doublon partiel `(reporter_id, target_type, target_id)` sur signalements ouverts), index (`user_id`, `asset_id`, `published_status`, `investment_day_of_month`, `market`, `horizon`), RLS, GRANT par colonne, append-only. **Testée sur PostgreSQL 16** (`npm run test:db`, 68 assertions).
- **Auth / rôles** : lien magique Supabase, profil créé par trigger, `requireUser` / `requireAdmin` / `requireTier`, admin en 404 pour les non-admins, `is_admin()` en base.
- **Journal d'investissement** : création, édition, archivage, suppression confirmée ; jour 1–28 (base + zod + UI) ; PEA forcé en EUR et réservé aux actifs éligibles (trigger) ; totaux par devise via `my_journal_totals()` (jamais d'addition entre devises) ; repère XOF indicatif affiché, jamais stocké ; liste paginée par curseur.
- **Révision mensuelle** : une par ligne et par mois (UNIQUE), FK composite empêchant toute révision croisée, pagination par curseur.
- **Signalements** : formulaire réutilisable, rate limit Redis 5/h + garde SQL 10/h, anti-doublon ouvert, traitement admin + audit atomique.
- **Stripe** : Checkout, Customer Portal, webhook avec signature vérifiée sur corps brut, idempotence `claim_billing_event` (claimed / duplicate / in_progress / reprise après échec), état **relu depuis l'API Stripe**, protection contre l'écrasement par un ancien abonnement, rôle admin préservé, payload stocké réduit (sans PII). Testé : signature absente/invalide → 400, signature valide → traitement.
- **Cron** : `cleanup` (rétention 400 j, audit jamais purgé) et `stripe-reconcile` (lots de 50, curseur Redis) fonctionnels ; authentification `CRON_SECRET` à comparaison constante.
- **Admin** : tableau de bord santé, signalements, flux Stripe, audit en lecture seule.

## 2. Reste en adaptateur / mock / à connecter

- **Clés** : Supabase (dont `SUPABASE_SERVICE_ROLE_KEY`), Stripe (`sk_`, `whsec_`, IDs de prix), Resend, Upstash, `CRON_SECRET`.
- **E-mail** : Resend réel si clé présente, sinon console ; Brevo/Postmark = stubs ; liste de suppression en Redis seulement (persistance en base prévue Brique 4) ; webhook Svix non testé contre de vrais payloads Resend.
- **Redis** : Upstash REST réel si configuré ; sinon mémoire locale **non partagée** (dev uniquement).
- **Marchés** : interfaces ETF EU / actions / BRVM sans fournisseur → statut `pending`, aucun chiffre écrit.
- **File d'attente** : contrat seulement (lève `QueueNotConfiguredError`).
- **Sentry** : logs JSON masqués ; SDK `@sentry/nextjs` non installé.
- **Briques 2 à 5** : catalogue `/assets` et fiches, workflow éditorial IA (colonne `published_status` prête), cours/quiz (`learning_progress` en lecture seule côté client), moteur d'alertes et rituel mensuel (`alerts_log` prête, cron `monthly-digest` = skip), overlap ETF.
- **Non fait en Brique 1** : UI de gestion des rôles (fonction `admin_set_user_role` prête), suppression de compte RGPD côté UI (cascade testée en base), CSP stricte.

## 3. Failles potentielles et cas limites à vérifier avant la Brique 2

**Stripe**
- Deux webhooks concurrents sur le même abonnement : chacun relit Stripe puis écrit sous verrou, mais une lecture plus ancienne peut être écrite en dernier (fenêtre de quelques ms). Corrigé au plus tard par `stripe-reconcile` (horaire) — à surveiller.
- `past_due` donne accès (période de grâce) : décision métier à valider.
- Prix Stripe inconnu → plan `free` + avertissement : vérifier les 4 IDs de prix.
- Customer Portal à configurer dans Stripe, sinon l'ouverture échoue. TVA/Stripe Tax non configurée.

**Charge (20 000 utilisateurs)**
- `getClaims()` évite un appel réseau par requête **seulement** si le projet Supabase utilise des clés JWT asymétriques ; sinon, repli sur `getUser()` réseau → activer les « JWT Signing Keys ».
- Sans Upstash en production, rate limiting et cache ne sont pas partagés entre instances.
- Rate limiting en « fail-open » si Redis tombe (seules les gardes SQL restent).
- SMTP Supabase par défaut très limité → brancher un SMTP (Resend) dans Supabase Auth avant ouverture.
- Compteurs admin `count: exact` : passer à des compteurs estimés quand `alerts_log` dépassera quelques millions de lignes.
- Sélecteur d'actifs limité à 500 entrées : à remplacer par une recherche en Brique 2.
- Crons horaires : nécessitent un plan Vercel payant.

**Données, devises, dates**
- Limite de 200 lignes de journal : contrôle non atomique (deux insertions simultanées peuvent dépasser de 1–2).
- Montants jusqu'à 10¹² : les nombres JSON au-delà de 2⁵³ centimes perdraient en précision (hors usage réaliste).
- Changement de fuseau du profil : aucune réplanification n'existe encore (moteur Brique 4).
- Cache du catalogue publié (TTL 5 min) : la Brique 2 doit appeler `invalidate()` à chaque publication.

**Droits d'accès**
- `admin_audit_logs` : un superutilisateur peut supprimer le trigger ; prévoir export des logs / PITR.
- Lien magique PKCE à ouvrir dans le même navigateur ; recommandé : modèle d'e-mail `token_hash` (déjà géré par `/auth/callback`).
- Types de base écrits à la main : générer avec `npm run db:types` et comparer.
- Utilisateurs existants avant migration : pas de profil → script de rattrapage nécessaire.
