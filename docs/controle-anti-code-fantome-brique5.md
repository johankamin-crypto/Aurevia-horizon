# Contrôle anti-code fantôme — Brique 5

Vérifications exécutées : 152 assertions SQL sur PostgreSQL 16 (9 nouvelles), 42 tests unitaires (14 nouveaux), TypeScript strict, build de production, test de fumée HTTP (routes protégées, filtres conservés après connexion), contrôle du calcul sur les données de démonstration.
**Non exécuté** : parcours de bout en bout sur un vrai projet Supabase.

## 1. Réellement implémenté et branché en base

| Volet | Fichiers |
|---|---|
| Migration | `supabase/migrations/20261222014735_brique5_overlap.sql` |
| Tests SQL | `supabase/tests/50_brique5_tests.sql` |
| Tests unitaires | `tests/brique5-overlap.test.ts`, `tests/brique5-filters.test.ts` |
| Calcul d'overlap | `src/lib/overlap/compute.ts` (pur), `src/lib/overlap/service.ts` (cache, lecture) |
| Page | `src/app/(member)/overlap/page.tsx` ; liens depuis la fiche ETF, le journal et le menu |
| Filtres catalogue | `src/lib/assets/catalog-filters.ts`, `src/lib/assets/queries.ts`, `src/app/(member)/assets/page.tsx` |
| Filtres journal | `src/lib/journal/filters.ts`, `src/lib/journal/queries.ts`, `src/app/(member)/journal/page.tsx` |
| Saisie des compositions | `src/lib/assets/content.ts` (ISIN facultatif, somme ≤ 100 %), formulaire admin |
| Signalement | `ReportAnomalyDialog` par ETF dans la comparaison (contexte pré-rempli) |
| Audit | trigger `asset_details_audit_composition`, affichage dans l'historique de la fiche admin |
| Seed | 2 ETF démo à composition complète (statut « données disponibles ») |

## 2. Reste en mock / seed / à connecter

- **Compositions réelles** : aucun fournisseur branché. Les compositions sont saisies par l'admin ; celles visibles aujourd'hui sont fictives (« Démo »). Le connecteur futur écrira en base avec l'acteur « système » (déjà tracé).
- **Formation gratuite permanente + passage direct au payant** : non fait. Aujourd'hui, cours, catalogue, journal et overlap sont accessibles à tout membre connecté ; `requireTier()` existe mais n'est utilisé nulle part.
- **Socle multilingue fr / en / es** : non fait. Tous les textes (interface, cours, e-mails) sont en français dans le code.
- **Tests de bout en bout** sur un projet Supabase réel (PostgREST, Auth, Resend, Stripe) : à faire en préproduction.

## 3. Failles potentielles et cas limites

**Charge (20 000 utilisateurs)**
- Comparaisons mises en cache 5 min par combinaison triée : au plus C(n, k) combinaisons possibles, mais seules celles réellement demandées sont calculées (calcul en mémoire, quelques millisecondes).
- Recherche texte du catalogue non mise en cache (sinon cardinalité illimitée) : 60 recherches / min / membre, balayage `ILIKE` adapté à quelques milliers de fiches. Au-delà, ajouter un index trigramme (`pg_trgm`).
- Liste des ETF du vérificateur bornée à 500.

**Cache**
- Invalidation par l'espace « catalog » (chaque action admin) + empreinte des données dans la clé : une donnée modifiée ne peut pas servir un ancien résultat, même si Redis n'a pas reçu l'invalidation. Sans Upstash, cache par instance (voir briques précédentes).

**Compositions manquantes ou datées**
- Statut « partiel » si moins de 90 % du fonds est publié, si des poids manquent, si la composition a plus de 120 jours ou si deux dates diffèrent de plus de 31 jours ; le chiffre est alors affiché « ≥ » (minimum observé).
- Rapprochement par ISIN, sinon par nom normalisé : deux libellés différents pour une même société ne sont pas rapprochés sans ISIN (sous-estimation possible).
- Le pourcentage décrit un chevauchement de positions ; il ne dit rien des devises, secteurs ou pays.

**Devises**
- L'overlap porte sur des poids (%), sans conversion. Les totaux du journal restent séparés par devise, y compris filtrés (testé en SQL).

**Droits d'accès**
- Lecture des compositions uniquement pour les fiches publiées ; ETF archivé ou brouillon => ignoré et signalé. Totaux filtrés en `security invoker` (RLS du membre, testé).
- Le signalement depuis l'overlap cible la fiche ETF : un membre ne peut avoir qu'un signalement ouvert par ETF, qu'il vienne de la fiche ou de la comparaison.
- Deux tests existants ont été mis à jour (nombre de fiches publiées visibles : 4 → 6, admin 5 → 7) à cause des 2 ETF démo ajoutés au seed, ainsi que la clé de cache attendue du catalogue.
