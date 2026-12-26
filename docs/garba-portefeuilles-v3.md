# V3 — Portefeuilles déclaratifs réels (préproduction)

## Activation

- Migration additive `20261226042000_garba_tracked_portfolios.sql` ; trois nouvelles tables RLS.
- `PORTFOLIOS_ENABLED=false` par défaut. Activer uniquement dans une préproduction après les tests et l'installation autorisée de la migration; aucune action Stripe, e-mail, source payante ou changement à l'ancien journal.
- La fonctionnalité apparaît dans `/dashboard` et dans l'espace membre `/portefeuilles`. Toutes les écritures passent par RPC d'authentification, propriétaire et quota vérifiés dans la base. Les tables refusent les écritures directes, y compris les administrateurs applicatifs d'autres comptes.
- Gratuit : un portefeuille, 300 opérations. Abonnés et admins : 20 portefeuilles, 1 500 opérations par portefeuille. En rétrogradation, tous restent lisibles/exportables ; seul le plus ancien reste modifiable dans sa limite gratuite. Suppression explicite par le propriétaire toujours possible (sans toucher au journal prévisionnel).

## Calculs

- Un portefeuille par devise ; aucun mélange EUR, USD, XOF, ni conversion ou somme inter-devises. Un compte-titres multi-devises peut être suivi par plusieurs portefeuilles. Le choix PEA est déclaratif et ne certifie pas l'éligibilité.
- Quantités, prix unitaires et coûts à huit décimales ; calcul exact en PostgreSQL numeric et BigInt pour la vue détaillée. Le prix moyen pondéré inclut les frais d'achat, les frais de vente réduisent le produit de cession.
- Cash = apports + ventes nettes + dividendes nets − retraits − achats avec frais − autres frais. Les apports doivent être saisis avant les achats ; ni cash négatif ni positions vendeuses. Les transactions sont ajoutées dans l'ordre des dates et une correction peut supprimer la dernière saisie, pas un événement ancien isolé.
- Valeur calculée = espèces + quantité ouverte × dernier prix déclaré ; si un seul prix manque, seule la valeur partielle connue est affichée, PAS un total, PAS un rendement. Les prix de plus de sept jours sont signalés. Les gains/pertes ne sont pas une déclaration fiscale.
- Gain net depuis le début = valeur calculée + retraits cumulés − apports cumulés. Ratio descriptif corrigé des apports/retraits dans le numérateur, divisé par les apports cumulés ; pas un rendement annualisé ou TWR/IRR.
- Les prix sont saisis manuellement par le propriétaire avec date et source déclarée. L'interface dit explicitement qu'il ne s'agit pas de cotations en direct. Aucun prix provenant d'un widget n'est extrait. L'intégration future d'une source de cours autorisée doit préserver ces identités, couvrir les mêmes calculs SQL/detail, distinguer la licence et la date/heure de la source, et ne jamais confondre prix manuels et vérifiés.
- L'historique ne permet pas encore opérations de scission/fusion, titres transférés sans transaction, levier, vente à découvert, fiscalité ou calcul de performance historique par date. Aucun prix de marché historique n'est inventé. Les dates de cours déclarés ne certifient pas l'exactitude de la valeur.

## Import/export

- Export CSV privé des opérations, encodé UTF-8. Les cellules textuelles sont neutralisées contre les formules de tableur.
- Import d'un **CSV au format Horizon exact**, 100 opérations par lot, 256 Ko maximum, même devise et en ordre chronologique. Les champs descriptifs nom/symbole/ISIN ne sont jamais utilisés pour identifier un titre : l'identifiant de référence est obligatoire pour achat, vente ou dividende. Utiliser un export vide comme en-tête de modèle ; les montants décimaux avec point, les dates ISO.
- L'identifiant de transaction original est préservé ; un identifiant vide reçoit un UUID déterministe lié au fichier, au portefeuille et à l'index de ligne. Rejouer le même fichier ne duplique pas les opérations, mais des identifiants modifiés peuvent représenter d'autres déclarations. Aucun rapprochement automatique avec un format courtier arbitraire.
- Un lot invalide (cash, devise, quantité, chronologie, droits, etc.) est intégralement annulé par une seule transaction PostgreSQL.

## Contrôles

Tests purs de calcul, format monétaire exact, CSV, localisation ; scénario SQL de bout en bout avec deux utilisateurs et un compte administrateur applicatif sans accès au portefeuille d'autrui, quotas, idempotence, devises, prix absents/anciens, cash, positions, correction, rétrogradation, effacement propriétaire et import atomique.
