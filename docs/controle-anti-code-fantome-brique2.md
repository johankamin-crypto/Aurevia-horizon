# Contrôle anti-code fantôme — Brique 2

Vérifications exécutées : 98 assertions SQL sur PostgreSQL 16 (`npm run test:db`), 14 tests unitaires (`npm test`), TypeScript strict, build de production Next.js 16, test de fumée HTTP (redirections, webhook, cron).
**Non exécuté** : un parcours de bout en bout contre un vrai projet Supabase (PostgREST + Auth). Les requêtes de l'app sont typées et les fonctions SQL testées, mais l'enchaînement navigateur → API Supabase reste à vérifier sur un projet de préproduction.

## 1. Réellement implémenté et branché en base

| Volet | Fichiers |
|---|---|
| Migration | `supabase/migrations/20261222014546_brique2_catalog.sql` |
| Catalogue `/assets` | `src/app/(member)/assets/page.tsx`, `src/lib/assets/{catalog-filters,queries}.ts` |
| Fiche `/assets/[id]` | `src/app/(member)/assets/[id]/{page,asset-actions}.tsx`, `src/lib/assets/content.ts` |
| Ajout au journal | `src/app/(member)/journal/new/page.tsx` (`?asset=`), `entry-form.tsx` |
| Admin fiches | `src/app/admin/assets/**`, `src/lib/assets/{admin-schema,publication}.ts` |
| Signalements | `src/app/admin/reports/**` |
| Cache versionné | `src/lib/connectors/cache.ts` |
| Langage prescriptif | `public.contains_prescriptive_language()` + `src/lib/domain/compliance.ts` |
| `past_due` | `src/app/(member)/account/page.tsx`, `src/app/(member)/layout.tsx` |

- Filtres combinables (zone, classe, PEA, horizon d'analyse, liquidité) validés en liste fermée, pagination 24 par page, lecture via cache 5 min, filtre `published_status = 'published'` explicite + RLS.
- Fiche niveau 1 (identifiants, devise, statut de cotation, badges PEA / SGI BRVM, liquidité, fraîcheur, source, rappel ordre à cours limité) et niveau 2 dépliable selon la classe (ETF, action, BRVM).
- Admin : création, édition, transitions contrôlées en base, liste de contrôle de publication, historique d'audit par fiche, invalidation du cache après chaque écriture.
- Écriture directe sur `assets` / `asset_details` retirée au rôle client : tout passe par les fonctions auditées.
- Bug corrigé au passage (Briques 1 et 2) : React 19 vidait les formulaires après une erreur de validation ; tous les formulaires utilisent maintenant `ActionForm`.

## 2. Reste en adaptateur / seed / briques suivantes

- Toutes les fiches visibles sont des **données de démonstration** (`is_demo = true`, sociétés et sources fictives). Aucune vraie fiche n'existe.
- Cours, TER, top positions et overlap sont **saisis à la main** par l'admin : les connecteurs marchés restent non configurés (aucune alimentation automatique).
- Agents IA : aucun. Le workflow `draft → review → published` est prêt à recevoir leurs brouillons.
- Signalements sur un cours : acceptés et traités, mais pas de page cours à lier (Brique 3).
- Vérificateur d'overlap multi-ETF (Brique 5), alertes et rituel mensuel (Brique 4).

## 3. Failles potentielles et cas limites à vérifier avant la Brique 3

**Cache**
- Sans Upstash en production, l'invalidation n'atteint que l'instance qui a publié : les autres peuvent servir l'ancienne version jusqu'à 5 min.
- Si Redis est injoignable lors d'une publication, l'invalidation échoue (journalisée) : jusqu'à 5 min de données périmées. Si Redis est injoignable à la lecture, l'app lit directement la base (pas de périmé, mais charge accrue).
- Le cache contient les fiches publiées complètes : ne jamais y ajouter de champ réservé à un plan payant sans clé de cache par plan.

**Charge (20 000 utilisateurs)**
- `count: "exact"` sur chaque page du catalogue (au premier remplissage du cache seulement) : passer à `planned` au-delà de quelques dizaines de milliers de fiches.
- Pagination par numéro de page (offset), bornée à 500 pages : adaptée à un catalogue de quelques milliers de fiches.
- 768 combinaisons de filtres × pages : chaque combinaison est chargée une fois par 5 min et par version.

**Droits admin**
- La détection de rôle admin dans les fonctions SQL repose sur `auth.uid()` ; `asset_publication_errors` accepte aussi le rôle de session `service_role` (lu via `current_setting('role')`, comportement de PostgREST) — à confirmer sur Supabase.
- Liste de termes interdits : une liste de motifs, pas une compréhension du texte. Une formulation prescriptive inédite peut passer ; la relecture humaine (`review`) reste indispensable.

**Champs nuls, devises, dates**
- Les JSON des fiches sont lus de façon tolérante (élément invalide ignoré, « En attente » affiché) : un JSON saisi hors admin (SQL direct, futur agent) peut donc disparaître silencieusement de l'affichage.
- L'équivalent EUR d'un cours BRVM utilise la parité fixe 655,957 ; il n'est jamais stocké ni additionné.
- Une fiche archivée reste liée aux lignes de journal existantes ; le membre voit « Actif indisponible » et la fiche n'est plus accessible.
- `data_as_of` est comparée à la date du serveur de base (UTC) : une fiche datée du jour peut être refusée quelques heures selon le fuseau de l'admin.
- Le badge « À actualiser » apparaît après 120 jours : seuil arbitraire à valider.

**Stripe**
- La rétrogradation en fin de relances dépend du réglage Stripe « après la dernière tentative » (`unpaid` ou `canceled`) : les deux sont gérés, mais le réglage doit être fait dans le tableau de bord Stripe.
