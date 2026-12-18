# Contrôle anti-code fantôme — Étape 6 (formation gratuite permanente, offre payante, requireTier)

## 1. Réellement implémenté et branché
- `src/lib/auth/entitlements.ts` (pur) : PAID_FEATURES, canUseFeature, meetsTier, hasPaidAccess, accessSituation, upgradePath.
- `src/lib/auth/session.ts` : requireFeature, requireTier (redirige vers /upgrade), checkFeature (actions).
- Pages gardées : /journal, /journal/new, /journal/[id], /overlap ; /assets (filtres avancés ignorés côté serveur) ; /assets/[id] (niveau 2 + boutons Journal/overlap).
- Actions : écriture du journal = checkFeature("journal") ; suppression toujours permise.
- /upgrade (page + suppression volontaire des données de journal), CTA « Passer à l'offre payante » sur /learn, /learn/[slug], /onboarding, /onboarding/express, /account.
- Checkout depuis /upgrade avec retour /upgrade?checkout=success|cancel&next=… (chemin interne validé).
- Dispatcher : `alertGate()` (pur) annule une alerte en file si le compte n'a plus de droit (`plan_free`).
- Migration 006 : has_paid_access, 5 politiques RLS restrictives, digest_candidates / enqueue_daily_briefs / assets_emit_events filtrés, claim_alert_batch + `entitled`.
- Tests : supabase/tests/60_step6_paid_access_tests.sql ; tests/step6-entitlements.test.ts.

## 2. À faire ensuite
- Socle multilingue fr/en/es ; tests E2E sur un vrai projet Supabase ; configuration SMTP/JWT/Upstash/Stripe (prix + portail)/Resend/crons.

## 3. Failles et cas limites
- Voir la réponse de livraison (redirections, past_due, repassage en free, droits admin, charge 20 000).
