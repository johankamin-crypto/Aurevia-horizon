# Contrôle anti-code fantôme — Étape 7 (socle multilingue fr / en / es)

## 1. Réellement implémenté et branché
- Migration 007 : profiles.locale (check fr/en/es, GRANT update(locale)), handle_new_user() (langue des métadonnées), claim_alert_batch() + locale, contains_prescriptive_language() fr + en + es.
- src/lib/i18n : config (résolution, Accept-Language, fmt, plural), define, messages/{common,labels,learn,account,journal,assets}, phrases, server (getLocale/getI18n).
- Composants : i18n-provider, locale-switcher ; action src/app/actions/locale.ts ; callback de connexion (cookie -> profil si vide) ; login (langue transmise à l'inscription).
- Pages traduites : layout, accueil, connexion, 404, /assets, /assets/[id], /journal (+ new, [id]), /overlap, /learn, /learn/[slug], /onboarding, /onboarding/express, /glossaire, /account, /upgrade, /desabonnement.
- Contenus : src/lib/learn/i18n/{courses.en,courses.es,glossary.i18n}.ts + localize.ts ; e-mails : src/lib/alerts/email-i18n.ts + templates.ts.
- Tests : supabase/tests/70_step7_i18n_tests.sql ; tests/step7-i18n.test.ts.

## 2. À faire ensuite
- Tests E2E sur un vrai projet Supabase ; configuration SMTP/JWT/Upstash/Stripe/Resend/crons ; modèles d'e-mail Supabase (lien magique) par langue ; relecture des traductions par des natifs ; langues it/pt/zh/ja.

## 3. Failles et cas limites
- Voir la réponse de livraison.
