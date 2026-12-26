# Horizon V3 — catalogue d'identité

Le référentiel et les dossiers éditoriaux sont deux niveaux distincts. Aucune
fiche détaillée n'est créée artificiellement. Les 3 730 ISIN ETF européens et
5 555 symboles de sociétés américaines versionnés (9 285), auxquels s'ajoute la
liste BRVM de la base, représentent le référentiel existant. Le total affiché
dans l'application est le compte exact des références actives en base, jamais
un nombre codé en dur. Les données existantes ne sont ni écrasées ni recopiées
en masse. Aucun import de démonstration ne doit être réalisé en production.

- `/assets/etf` : onglets zone euro, États-Unis, BRVM, recherche paginée,
  compte exact de références, ouverture d'une fiche par son UUID.
- `/assets/etf/[id]` : fiche d'identité sourcée et datée, accessible aux membres
  gratuits et payants. Une référence inactive ou inexistante reçoit 404
  après authentification. Les données absentes sont explicitement signalées.
- Le dossier éditorial reste accessible à son URL historique. Un lien depuis
  la fiche d'identité est affiché uniquement si la fiche publiée non fictive
  a la même identité officielle. Pas de rapprochement par nom; les ISIN
  différents ne sont jamais fusionnés.
- Les devises du fonds, de cotation et du journal ne sont pas confondues.
  La valeur affichée pour le journal est son réglage par défaut et non
  la confirmation d'un cours ou d'une exécution.
- Le journal peut matérialiser une référence à la demande (accès payant
  inchangé), rechercher au-delà des 500 premières fiches et conserver
  l'identifiant explicitement sélectionné. Les sélecteurs sont bornés et
  paginés; la recherche est limitée côté serveur.
- Le comparateur affiche les ETF publiés, y compris les ETF non éligibles
  PEA (classe SQL historique `etf_pea`). Sans composition datée et
  exploitable, aucun recouvrement n'est présenté comme exact. Les doublons
  connus ne sont pas comptés deux fois; si des lignes de même identité portent
  des poids différents, le poids reste inconnu et la source doit être
  vérifiée. Aucune position personnelle n'est supprimée.
- La migration `20261226042001_garba_reference_identity.sql` ne supprime
  aucune table, aucune ligne ni aucun compte. Elle sérialise la création
  journal par référence et traite correctement les conflits sur les deux
  contraintes d'unicité. Elle refuse les nouveaux doublons d'une composition,
  sans réécrire les anciennes données. À valider sur préproduction isolée
  avant toute installation distante.

Les fiches d'identité ne prétendent pas proposer 9 333 cours instantanés,
performances, ratios ou compositions. L'enrichissement dépend de l'existence
de données fiables et habilitées à être affichées. Aucun coût de source de
données ni modèle d'IA distant n'est engagé par ce lot.
