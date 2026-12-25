# Contrôle anti-code fantôme — Brique 3

Vérifications exécutées : 122 assertions SQL sur PostgreSQL 16 (dont 24 nouvelles), 22 tests unitaires (dont 8 nouveaux), TypeScript strict, build de production, contrôle que les réponses des quiz sont absentes du code envoyé au navigateur, test de fumée HTTP.
**Non exécuté** : parcours de bout en bout contre un vrai projet Supabase (comme pour la Brique 2).

## 1. Réellement implémenté et branché en base

| Volet | Fichiers |
|---|---|
| Migration | `supabase/migrations/20261222014609_brique3_learning.sql` |
| Tests SQL | `supabase/tests/30_brique3_tests.sql` |
| Tests unitaires | `tests/brique3.test.ts` |
| Contenu | `src/lib/learn/courses.data.ts`, `glossary.data.ts`, `grading.ts`, `catalog.ts` (server-only) |
| Onboarding | `src/app/onboarding/{page,actions}.tsx`, `src/app/onboarding/express/page.tsx` |
| Cours et quiz | `src/app/(member)/learn/{page,actions}.tsx`, `learn/[slug]/page.tsx`, `src/components/quiz-form.tsx` |
| Glossaire | `src/app/glossaire/page.tsx` (public) |
| Signalement | `src/components/report-anomaly-dialog.tsx` (fiches et cours) |
| Intégration | bandeau d'accueil dans l'espace membre, liens Apprendre / Glossaire, section Apprentissage dans `/account` |

- `profiles` : `onboarding_path` (seul champ ajouté modifiable par le membre), `onboarding_chosen_at` (posé par trigger), `express_quiz_score` / `express_quiz_at` (serveur uniquement).
- `learning_progress` : `last_score`, `attempts_count`, `last_attempt_id`, `first_completed_at`.
- `record_quiz_attempt()` : UPSERT atomique sur `UNIQUE(user_id, course_code)`, ignoré si l'identifiant de tentative est rejoué, meilleur score et validation jamais dégradés, niveau calculé mis à jour. Exécutable uniquement par le rôle serveur.
- `record_express_quiz()` : enregistre le positionnement sans toucher la progression des cours.
- Faits réglementaires vérifiés le 17/12/2026 : PEA (150 000 €, 20 000 € PEA jeune, règle des 5 ans), BRVM en T+2 depuis le 4/12/2025, UE en T+2 puis T+1 au 11/10/2027, États-Unis en T+1 depuis mai 2024.

## 2. Reste en seed / adaptateur / briques suivantes

- Cours rédigés en dur dans le code : pas d'éditeur admin des cours (une modification = un déploiement, avec revue de code).
- Aucune donnée de marché réelle n'est utilisée dans les cours (exemples fictifs signalés comme tels).
- Brique 4 : moteur d'alertes par lots, Resend, rituel mensuel (`monthly_digest`), e-mails d'onboarding.
- Brique 5 : vérificateur d'overlap entre ETF (le cours B2 explique la notion, sans calcul).

## 3. Failles potentielles et cas limites à vérifier avant la Brique 4

**Charge (20 000 utilisateurs)**
- Contenus et glossaire servis depuis la mémoire : aucun appel base, Redis ou externe. Seule la progression est lue (≤ 8 lignes par index unique).
- Chaque validation de quiz = 1 appel RPC (UPSERT + recalcul du niveau sur ≤ 8 lignes). Rate limit 30 validations / 10 min / membre.
- Le client service_role est utilisé pour ces écritures (restreint à deux fonctions SQL) : la clé doit rester exclusivement côté serveur.

**Double-clic et rejeu**
- Bouton désactivé pendant l'envoi + identifiant de tentative : un second envoi identique est ignoré (testé en SQL, y compris avec un score falsifié).
- Un membre peut refaire un quiz autant qu'il veut (dans la limite du rate limit) : le meilleur score mesure la compréhension, pas une certification.
- Les explications révèlent les bonnes réponses après validation : assumé (objectif pédagogique).

**Droits / RLS**
- Le membre ne peut écrire ni sa progression, ni son score express, ni son niveau calculé (GRANT par colonne + trigger, testés).
- L'admin ne lit pas les progressions individuelles (moindre privilège). Des statistiques agrégées seraient à ajouter par une fonction dédiée si besoin.
- Les signalements sur cours apparaissent dans `/admin/reports` sans lien vers une page d'édition (contenu dans le code).

**Conformité éditoriale**
- Test automatique : aucun terme injonctif dans les 8 cours, les 24 questions et le glossaire. Il a d'ailleurs détecté deux formulations neutres (« facilité à acheter ») que j'ai reformulées : la liste de motifs produit des faux positifs et ne remplace pas une relecture humaine.
- Les règles PEA et les cycles de règlement évoluent : `CONTENT_VERSION` et la date affichée doivent être mis à jour à chaque révision. Le taux des prélèvements sociaux n'est volontairement pas cité.

**Fuseaux horaires**
- `onboarding_chosen_at`, `last_attempted_at` et `express_quiz_at` sont stockés en UTC (timestamptz) ; l'affichage dans le fuseau du profil sera nécessaire pour le rituel mensuel (Brique 4).
- Le cours A1 mentionne le décalage Paris / New York qui varie quelques semaines par an (changements d'heure non simultanés).
