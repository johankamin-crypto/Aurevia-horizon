# Historique SQL Horizon : rapprochement des versions

Les noms et dates des 14 scripts historiques ont été alignés sur les versions réellement enregistrées par Supabase avant le lot GARBA, sans modifier leurs fichiers SQL. Cela évite de considérer les migrations anciennes comme des migrations à rejouer. Les trois migrations GARBA sont inchangées.

Comparaison du 25 décembre 2026 : 13 scripts correspondent après normalisation des commentaires et des espaces. Le script historique reference_instruments présente une différence dans la première variante de la fonction reference_journal_asset(text), supprimée explicitement et remplacée par la migration suivante (reference_eu_brvm_pea), puis actualisée par reference_us_equities. Les tests de migration à partir de zéro doivent rester verts. Cette différence historique ne justifie pas une modification manuelle des données ou un rejeu.

Avant tout déploiement distant : contrôler les noms/version et objets présents, sauvegarder la base, puis appliquer uniquement les trois nouvelles migrations. Le déploiement automatique Supabase reste désactivé jusqu'à validation. Ne jamais utiliser un seed de démonstration en production.
