/** Module 6 — Comportement, protection et méthode (cours 21 à 24). Exemples fictifs. */
import { q, type IntensiveLesson } from "../types.ts";

const AMF = { label: "AMF — espace épargnants", url: "https://www.amf-france.org/fr/espace-epargnants" };
const AMF_LN = { label: "AMF — listes noires et mises en garde", url: "https://www.amf-france.org/fr/espace-epargnants/proteger-son-epargne/listes-noires-et-mises-en-garde" };
const IEFP = { label: "La finance pour tous (IEFP)", url: "https://www.lafinancepourtous.com" };
const BDF = { label: "Mes questions d'argent (Banque de France)", url: "https://www.mesquestionsdargent.fr" };
const ORIAS = { label: "ORIAS — registre des intermédiaires", url: "https://www.orias.fr" };

export const LESSONS_FR_6: IntensiveLesson[] = [
  {
    n: 21,
    module: 6,
    title: "Les biais comportementaux",
    minutes: 15,
    objective: "Reconnaître les principaux biais qui influencent les décisions financières et les garde-fous qui en limitent l'effet.",
    sections: [
      {
        heading: "Des raccourcis mentaux",
        body: "La finance comportementale montre que les décisions financières ne sont pas toujours rationnelles. L'aversion à la perte fait ressentir une perte plus fortement qu'un gain de même montant. L'excès de confiance pousse à surestimer ses capacités de prévision. Le biais de confirmation conduit à chercher les informations qui confortent une idée déjà faite. Ces biais sont universels : les connaître ne les supprime pas, mais aide à les repérer.",
      },
      {
        heading: "Ancrage, mimétisme et disponibilité",
        body: "L'ancrage consiste à se fixer sur un chiffre de référence, comme le prix d'achat d'un titre, au détriment des informations nouvelles. Le mimétisme pousse à faire comme la majorité, par exemple à investir dans ce dont tout le monde parle sur les réseaux sociaux. Le biais de disponibilité donne trop de poids aux événements récents ou spectaculaires. Ces mécanismes amplifient les mouvements de marché, à la hausse comme à la baisse.",
      },
      {
        heading: "Des garde-fous",
        body: "Quelques pratiques limitent l'effet des biais : écrire à l'avance ses règles (montant, fréquence, motifs de révision), automatiser les versements, fixer un délai de réflexion avant toute décision importante, consulter son placement moins souvent, et tenir un journal des décisions avec leurs raisons. Relire ce journal après coup permet de distinguer une bonne décision d'un résultat chanceux. C'est le rôle du journal d'Aurevia Horizon.",
      },
    ],
    example:
      "Exemple fictif : Hugo a acheté un titre à 40 €. Il vaut 28 € et Hugo refuse d'envisager toute révision « tant qu'il n'est pas revenu à 40 € ». Le prix d'achat agit comme une ancre : il ne dit rien de la situation actuelle de l'entreprise.",
    keyPoints: [
      "L'aversion à la perte fait ressentir une perte plus fortement qu'un gain équivalent.",
      "Excès de confiance, confirmation, ancrage, mimétisme, disponibilité : des biais universels.",
      "Règles écrites, automatisation et délai de réflexion limitent leur effet.",
      "Un journal des décisions distingue une bonne décision d'un résultat chanceux.",
    ],
    limits: [
      "Connaître ses biais ne suffit pas à les neutraliser.",
      "Ce cours décrit des mécanismes, il ne juge pas les décisions de chacun.",
    ],
    sources: [AMF, IEFP],
    quiz: [
      q("I21-1", "L'aversion à la perte signifie que :", ["Une perte est ressentie plus fortement qu'un gain de même montant", "On ne perd jamais d'argent", "On préfère les livrets"], "a", "La douleur d'une perte dépasse le plaisir d'un gain équivalent."),
      q("I21-2", "Se fixer sur son prix d'achat pour décider est un exemple de :", ["Diversification", "Biais d'ancrage", "Rééquilibrage"], "b", "Le prix d'achat sert d'ancre, alors qu'il ne dit rien de la situation actuelle."),
      q("I21-3", "Investir dans ce dont tout le monde parle sur les réseaux sociaux illustre :", ["L'aversion à la perte", "La règle de 72", "Le mimétisme"], "c", "Le mimétisme pousse à suivre le comportement de la majorité."),
      q("I21-4", "Lequel est un garde-fou contre les biais ?", ["Consulter ses placements toutes les heures", "Écrire ses règles à l'avance", "Suivre les rumeurs"], "b", "Des règles écrites à l'avance limitent les décisions prises sous l'émotion."),
      q("I21-5", "Un journal des décisions sert surtout à :", ["Distinguer une bonne décision d'un résultat chanceux", "Prévoir les cours de bourse", "Réduire les impôts"], "a", "Relire les raisons d'une décision permet d'en juger la qualité indépendamment du résultat."),
    ],
  },
  {
    n: 22,
    module: 6,
    title: "Repérer et éviter les arnaques financières",
    minutes: 15,
    objective: "Reconnaître les signaux des arnaques les plus fréquentes et savoir vérifier un intermédiaire.",
    sections: [
      {
        heading: "Les signaux d'alerte",
        body: "Les arnaques financières partagent des traits communs : promesse de rendement élevé et rapide, insistance sur l'absence de risque, pression pour décider vite, contact non sollicité (appel, message, publicité sur les réseaux), demande de virement vers un compte à l'étranger ou de paiement en cryptoactifs, interlocuteur qui se dit conseiller d'une banque connue. Plus la promesse est séduisante, plus la vérification est nécessaire.",
      },
      {
        heading: "Les formes fréquentes",
        body: "Parmi les fraudes courantes : faux placements en cryptoactifs ou sur le Forex, faux livrets à taux élevé usurpant le nom d'une banque, investissements dans des biens atypiques (vin, montres, places de parking) présentés comme sûrs, systèmes pyramidaux qui rémunèrent les premiers entrants avec l'argent des suivants, faux conseillers bancaires demandant de valider une opération. Les escrocs usurpent souvent l'identité de sociétés autorisées.",
      },
      {
        heading: "Vérifier avant d'agir",
        body: "L'AMF publie des listes noires de sites et sociétés non autorisés et des mises en garde. Le registre de l'ORIAS indique si un intermédiaire (conseiller en investissements financiers, courtier) est immatriculé. Le registre REGAFI recense les établissements bancaires et de paiement autorisés. AMF Épargne Info Service répond aux questions des épargnants. En cas d'escroquerie, un dépôt de plainte et le signalement aux autorités sont les démarches habituelles.",
      },
    ],
    example:
      "Exemple fictif : Mariam reçoit un message proposant un « livret » à 9 % par an, « capital protégé », au nom d'une grande banque, à ouvrir sous 48 heures par virement sur un compte à l'étranger. Taux très supérieur aux livrets du marché, urgence et compte étranger : trois signaux d'alerte réunis.",
    keyPoints: [
      "Rendement élevé, absence de risque affichée et urgence sont des signaux d'alerte.",
      "Les escrocs usurpent souvent l'identité de sociétés autorisées.",
      "Listes noires de l'AMF, registres ORIAS et REGAFI permettent de vérifier.",
      "Un vrai conseiller bancaire ne demande jamais ses codes ou la validation d'une opération inconnue.",
    ],
    limits: [
      "Être absent d'une liste noire ne prouve pas qu'une offre est légitime.",
      "Les techniques de fraude évoluent : les mises en garde de l'AMF sont régulièrement mises à jour.",
    ],
    sources: [AMF_LN, ORIAS, BDF],
    quiz: [
      q("I22-1", "Lequel est un signal d'alerte typique d'une arnaque ?", ["Un document d'informations clés disponible", "Une pression pour décider dans les 48 heures", "Un intermédiaire immatriculé à l'ORIAS"], "b", "L'urgence empêche de vérifier : c'est une technique classique de fraude."),
      q("I22-2", "Où vérifier si un site de placement figure parmi les acteurs non autorisés ?", ["Sur les listes noires de l'AMF", "Dans les commentaires du site", "Sur la publicité elle-même"], "a", "L'AMF publie des listes noires et des mises en garde."),
      q("I22-3", "Un système pyramidal :", ["Est un fonds indiciel", "Est une enveloppe fiscale", "Rémunère les premiers entrants avec l'argent des suivants"], "c", "Il s'effondre quand les nouveaux entrants ne suffisent plus."),
      q("I22-4", "Absent des listes noires, un site est-il forcément légitime ?", ["Oui, toujours", "Non, il faut aussi vérifier les registres d'agrément", "Oui, s'il a un beau site"], "b", "Les listes noires ne sont pas exhaustives ; il faut vérifier l'agrément."),
      q("I22-5", "Le registre ORIAS permet de vérifier :", ["L'immatriculation d'un intermédiaire", "Le cours d'une action", "Le taux du Livret A"], "a", "L'ORIAS recense les intermédiaires en assurance, banque et finance immatriculés."),
    ],
  },
  {
    n: 23,
    module: 6,
    title: "Lire une information financière",
    minutes: 15,
    objective: "Savoir où trouver l'information fiable sur un produit ou une entreprise, et la distinguer de la communication commerciale.",
    sections: [
      {
        heading: "Les documents réglementaires",
        body: "Pour un fonds ou un produit d'investissement, le document d'informations clés (DIC) présente en quelques pages l'objectif, l'indicateur de risque de 1 à 7, les scénarios de performance et les coûts. Le prospectus, plus long, détaille les règles de fonctionnement. Pour une entreprise cotée, le rapport annuel et les communiqués de résultats présentent son activité, ses comptes et ses risques. Ces documents engagent leur émetteur.",
      },
      {
        heading: "Information et communication",
        body: "Une publicité, une vidéo d'influenceur ou un article sponsorisé n'ont pas les mêmes obligations qu'un document réglementaire. La réglementation impose que la communication commerciale soit claire, exacte et non trompeuse, et qu'elle présente les risques de façon équilibrée, mais elle reste conçue pour convaincre. Un contenu rémunéré doit être signalé comme tel. Remonter à la source réglementaire permet de vérifier ce qui est affirmé.",
      },
      {
        heading: "Lire un chiffre avec recul",
        body: "Quelques questions aident à lire n'importe quel chiffre : sur quelle période est-il calculé ? Est-il avant ou après frais et impôts ? Est-il annualisé ou cumulé ? Quel indice de référence sert de comparaison ? Les performances passées sont-elles présentées avec leurs pires années ? Une performance de 40 % sur cinq ans correspond à environ 7 % par an, ce qui n'est pas la même information.",
      },
    ],
    example:
      "Exemple fictif : une publicité met en avant « +60 % ». Le DIC révèle qu'il s'agit d'une performance cumulée sur dix ans, avant frais, soit moins de 5 % par an, avec une année à −25 % et un indicateur de risque de 6 sur 7.",
    keyPoints: [
      "Le DIC résume objectif, risque (1 à 7), scénarios et coûts d'un produit.",
      "Rapport annuel et communiqués de résultats informent sur une entreprise cotée.",
      "La communication commerciale doit être équilibrée mais reste conçue pour convaincre.",
      "Période, frais, annualisation et indice de référence changent le sens d'un chiffre.",
    ],
    limits: [
      "Les scénarios de performance d'un DIC sont des simulations, pas des prévisions.",
      "Ce cours n'évalue aucun produit ni aucune entreprise.",
    ],
    sources: [AMF, IEFP],
    quiz: [
      q("I23-1", "Le DIC d'un fonds présente notamment :", ["L'objectif, le risque, les scénarios et les coûts", "Le salaire du gérant", "Les cours des 10 prochaines années"], "a", "C'est un document réglementaire court et standardisé."),
      q("I23-2", "Une vidéo sponsorisée sur un placement :", ["A la même valeur qu'un prospectus", "Doit être signalée comme rémunérée et reste conçue pour convaincre", "Est toujours interdite"], "b", "Elle doit être signalée et ne remplace pas les documents réglementaires."),
      q("I23-3", "Une performance de 40 % sur cinq ans correspond à environ :", ["40 % par an", "8 % par an exactement", "7 % par an"], "c", "1,40 à la puissance 1/5 donne environ 1,07, soit environ 7 % par an."),
      q("I23-4", "Les scénarios de performance d'un DIC sont :", ["Des simulations", "Des engagements de l'émetteur", "Des résultats passés uniquement"], "a", "Ce sont des simulations qui ne garantissent aucun résultat."),
      q("I23-5", "Dans l'exemple, quelle information change la lecture du « +60 % » ?", ["La couleur de la publicité", "Le fait qu'il soit cumulé sur dix ans et avant frais", "Le nom du fonds"], "b", "Cumulé sur dix ans et avant frais, il correspond à moins de 5 % par an."),
    ],
  },
  {
    n: 24,
    module: 6,
    title: "Construire sa méthode financière personnelle",
    minutes: 20,
    objective: "Assembler les notions de la formation en une méthode personnelle, écrite et révisable, sans recommandation de produit.",
    sections: [
      {
        heading: "Les étapes dans l'ordre",
        body: "La formation suit un ordre logique : connaître sa situation (cours 1), tenir un budget (cours 2), constituer une réserve de précaution (cours 3), traiter les dettes coûteuses (cours 5 à 7), puis seulement envisager des placements adaptés à chaque horizon (cours 9 à 20). Cet ordre n'est pas une règle, mais il évite des situations fragiles, comme placer en bourse une somme dont on pourrait avoir besoin le mois suivant.",
      },
      {
        heading: "Objectifs, horizons, contraintes",
        body: "Une méthode personnelle commence par lister ses objectifs (réserve, projet à 3 ans, retraite), leur montant approximatif et leur horizon. Viennent ensuite les contraintes : tolérance aux pertes, revenus stables ou non, situation familiale, connaissances. Associer chaque objectif à son horizon aide à choisir des catégories de supports cohérentes, en gardant à l'esprit que plusieurs objectifs coexistent souvent.",
      },
      {
        heading: "Écrire, appliquer, réviser",
        body: "Une méthode écrite précise : quoi, combien, à quelle fréquence, dans quelle enveloppe, et à quelles occasions elle sera révisée (changement de situation, revue annuelle). Elle peut être suivie dans le journal d'Aurevia Horizon. Pour une recommandation personnalisée, seul un professionnel habilité peut intervenir : un conseiller en investissements financiers immatriculé à l'ORIAS, après analyse complète de la situation.",
      },
    ],
    example:
      "Exemple fictif de structure (sans produit) : « Objectif 1 : réserve de 4 mois de dépenses, horizon immédiat, versement de 150 €/mois jusqu'à atteinte. Objectif 2 : projet dans 4 ans, 100 €/mois, support peu risqué. Objectif 3 : long terme, 80 €/mois. Revue chaque janvier ou en cas de changement de situation. »",
    keyPoints: [
      "Situation, budget, réserve, dettes, puis placements : un ordre qui évite les situations fragiles.",
      "Chaque objectif a un montant, un horizon et des contraintes.",
      "Une méthode écrite précise quoi, combien, quand et quand la réviser.",
      "Une recommandation personnalisée relève d'un professionnel immatriculé à l'ORIAS.",
    ],
    limits: [
      "Cette formation est éducative : elle ne dit à personne quoi faire de son argent.",
      "Une méthode doit être révisée quand la situation change.",
    ],
    sources: [ORIAS, AMF, BDF],
    quiz: [
      q("I24-1", "Selon l'ordre logique de la formation, que vient-il avant les placements en bourse ?", ["Rien, on commence par la bourse", "Le budget, la réserve de précaution et le traitement des dettes coûteuses", "L'achat immobilier obligatoirement"], "b", "Cet ordre évite par exemple de placer en bourse une somme nécessaire à court terme."),
      q("I24-2", "Pour chaque objectif, une méthode personnelle précise notamment :", ["Le montant et l'horizon", "Le cours de bourse du jour", "Le nom d'un influenceur"], "a", "Montant et horizon orientent le choix des catégories de supports."),
      q("I24-3", "Une méthode écrite doit être révisée :", ["Jamais", "Chaque heure", "Lors d'une revue périodique ou d'un changement de situation"], "c", "Une révision régulière et lors des changements de vie la garde pertinente."),
      q("I24-4", "Qui peut fournir une recommandation d'investissement personnalisée ?", ["Une application éducative", "Un professionnel habilité, par exemple un CIF immatriculé à l'ORIAS", "Un forum en ligne"], "b", "Seul un professionnel habilité peut donner un conseil personnalisé après analyse de la situation."),
      q("I24-5", "Cette formation :", ["Indique quels produits choisir", "Garantit un résultat financier", "Est éducative et ne dit à personne quoi faire de son argent"], "c", "Elle donne des notions et une méthode, sans recommandation personnalisée."),
    ],
  },
];
