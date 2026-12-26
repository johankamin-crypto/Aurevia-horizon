/** Module 1 — Budget et bases (cours 1 à 4). Exemples fictifs. */
import { q, type IntensiveLesson } from "../types.ts";

const AMF = { label: "AMF — espace épargnants", url: "https://www.amf-france.org/fr/espace-epargnants" };
const IEFP = { label: "La finance pour tous (IEFP)", url: "https://www.lafinancepourtous.com" };
const BDF = { label: "Mes questions d'argent (Banque de France)", url: "https://www.mesquestionsdargent.fr" };
const INSEE = { label: "INSEE — indice des prix", url: "https://www.insee.fr" };

export const LESSONS_FR_1: IntensiveLesson[] = [
  {
    n: 1,
    module: 1,
    title: "Faire le point sur sa situation financière",
    minutes: 15,
    objective: "Savoir dresser un état des lieux simple : ce qui entre, ce qui sort, ce que l'on possède et ce que l'on doit.",
    sections: [
      {
        heading: "Les flux : revenus et dépenses",
        body: "Les flux décrivent l'argent qui circule chaque mois. Côté entrées : salaire net, revenus d'activité indépendante, aides, pensions, loyers perçus. Côté sorties : logement, alimentation, transport, abonnements, remboursements de crédits, loisirs. Relever trois mois de relevés bancaires donne une image plus fidèle qu'un seul mois, car certaines dépenses reviennent de façon irrégulière (assurance annuelle, taxe, cadeaux, réparations).",
      },
      {
        heading: "Le patrimoine : ce que l'on possède et ce que l'on doit",
        body: "Le patrimoine est une photographie à un instant donné. L'actif regroupe ce que l'on possède : comptes et livrets, épargne placée, véhicule, logement éventuel. Le passif regroupe ce que l'on doit : capital restant dû des crédits, dettes envers des proches, découvert. La différence entre les deux est le patrimoine net. Il peut être négatif en début de vie active, notamment après un crédit étudiant ou automobile.",
      },
      {
        heading: "Le reste à vivre et la capacité d'épargne",
        body: "Le reste à vivre correspond à ce qui reste une fois les charges fixes payées (logement, crédits, assurances, énergie). La capacité d'épargne est la part des revenus qui n'est pas dépensée sur un mois moyen. Ces deux indicateurs servent de base à toutes les décisions suivantes : constituer une réserve, rembourser une dette ou placer une somme. Ils évoluent avec la vie (changement d'emploi, naissance, déménagement).",
      },
    ],
    example:
      "Exemple fictif : Awa perçoit 1 900 € nets par mois. Ses charges fixes s'élèvent à 1 050 € (loyer 700 €, crédit auto 180 €, assurances et énergie 170 €). Son reste à vivre est donc de 850 €. Ses dépenses variables moyennes sur trois mois sont de 700 € : sa capacité d'épargne moyenne est d'environ 150 € par mois.",
    keyPoints: [
      "Les flux (revenus et dépenses) se mesurent sur plusieurs mois pour lisser les dépenses irrégulières.",
      "Le patrimoine net est la différence entre ce que l'on possède et ce que l'on doit.",
      "Le reste à vivre est ce qui reste après les charges fixes.",
      "La capacité d'épargne est la base de toute décision d'épargne ou de placement.",
    ],
    limits: [
      "Cet état des lieux est déclaratif : sa qualité dépend de l'exactitude des montants relevés.",
      "Il ne dit pas quoi faire de l'épargne disponible : cela dépend de la situation et des objectifs de chacun.",
    ],
    sources: [BDF, IEFP],
    quiz: [
      q("I1-1", "Pourquoi relever plusieurs mois de dépenses plutôt qu'un seul ?", ["Certaines dépenses ne reviennent qu'une ou deux fois par an", "Le relevé d'un seul mois est souvent incomplet côté banque", "Les revenus varient davantage que les dépenses d'un mois à l'autre"], "a", "Une assurance annuelle ou une réparation peuvent fausser un mois isolé ; trois mois donnent une moyenne plus fidèle."),
      q("I1-2", "Le patrimoine net correspond à :", ["La somme des revenus perçus sur une année", "Ce que l'on possède moins ce que l'on doit", "Le solde moyen du compte courant sur l'année"], "b", "Actif (ce que l'on possède) moins passif (ce que l'on doit) : c'est le patrimoine net."),
      q("I1-3", "Le reste à vivre se calcule :", ["Après les dépenses de loisirs et d'alimentation", "Avant le paiement du loyer et des crédits", "Après les charges fixes"], "c", "Il s'agit de ce qui reste une fois payées les charges fixes : logement, crédits, assurances, énergie."),
      q("I1-4", "Un patrimoine net négatif est-il possible ?", ["Oui, si les dettes dépassent ce que l'on possède", "Non, il est au minimum égal à zéro", "Seulement pour une entreprise, pas pour un ménage"], "a", "C'est fréquent en début de vie active, par exemple après un crédit étudiant ou automobile."),
      q("I1-5", "Dans l'exemple d'Awa, d'où vient la capacité d'épargne de 150 € ?", ["De son salaire net moins toutes ses charges fixes", "De son reste à vivre moins ses dépenses variables", "De son salaire net moins ses dépenses variables"], "b", "Reste à vivre (850 €) moins dépenses variables moyennes (700 €) : environ 150 € par mois."),
    ],
  },
  {
    n: 2,
    module: 1,
    title: "Construire et suivre un budget",
    minutes: 15,
    objective: "Connaître les principales méthodes de budget et comprendre comment en suivre un dans la durée.",
    sections: [
      {
        heading: "Trois méthodes courantes",
        body: "La méthode des pourcentages répartit les revenus nets en grandes masses, par exemple une part pour les besoins essentiels, une part pour les envies et une part pour l'épargne ; la règle souvent citée « 50/30/20 » n'est qu'un repère, pas une norme. La méthode des enveloppes attribue un montant fixe à chaque catégorie et s'arrête quand l'enveloppe est vide. Le budget « base zéro » affecte chaque euro à un usage précis jusqu'à ce que le solde prévu soit nul.",
      },
      {
        heading: "Fixe, variable, occasionnel",
        body: "Classer les dépenses en trois familles facilite le suivi. Les dépenses fixes reviennent chaque mois pour un montant connu (loyer, abonnements). Les dépenses variables changent d'un mois à l'autre (courses, carburant). Les dépenses occasionnelles arrivent une ou deux fois par an (vacances, rentrée, impôts) : les diviser par douze et les provisionner chaque mois évite qu'elles déséquilibrent un seul mois.",
      },
      {
        heading: "Suivre sans s'épuiser",
        body: "Un budget utile est un budget tenu. Un point rapide chaque semaine, puis un bilan mensuel, suffit souvent. Les applications bancaires catégorisent automatiquement les opérations, avec des erreurs qu'il vaut mieux corriger. Un tableur reste une option simple et gratuite. L'écart entre prévu et réalisé n'est pas un échec : il informe sur les dépenses réelles et permet d'ajuster le budget suivant.",
      },
    ],
    example:
      "Exemple fictif : Karim paie 480 € d'assurance auto et habitation une fois par an et environ 600 € de cadeaux en décembre. Provisionner (480 + 600) / 12 = 90 € par mois sur un livret évite un mois de décembre déficitaire.",
    keyPoints: [
      "Les pourcentages comme 50/30/20 sont des repères, pas des règles universelles.",
      "La méthode des enveloppes plafonne chaque catégorie de dépense.",
      "Les dépenses occasionnelles se provisionnent en divisant leur coût annuel par douze.",
      "L'écart entre prévu et réalisé sert à ajuster, pas à juger.",
    ],
    limits: [
      "Aucune méthode n'est adaptée à tous : revenus irréguliers, famille nombreuse ou zone chère changent les proportions.",
      "La catégorisation automatique des banques peut se tromper et doit être vérifiée.",
    ],
    sources: [BDF, IEFP],
    quiz: [
      q("I2-1", "La règle « 50/30/20 » est :", ["Une règle fixée par la Banque de France", "Un repère indicatif de répartition", "Un plafond de dépenses imposé par les banques"], "b", "C'est un repère souvent cité, à adapter à sa situation ; ce n'est ni une norme ni une loi."),
      q("I2-2", "Dans la méthode des enveloppes :", ["Chaque catégorie reçoit un montant maximal fixé d'avance", "Les dépenses sont notées après coup, sans aucun plafond", "Chaque euro reçoit un usage jusqu'à un solde prévu nul"], "a", "Chaque catégorie reçoit un montant ; quand l'enveloppe est vide, la catégorie est épuisée pour le mois."),
      q("I2-3", "Comment intégrer une dépense annuelle de 600 € dans un budget mensuel ?", ["La payer le mois venu, sans préparation", "La répartir sur les trois mois suivants", "Mettre de côté 50 € chaque mois"], "c", "600 € / 12 = 50 € mis de côté chaque mois, pour ne pas déséquilibrer le mois du paiement."),
      q("I2-4", "Le carburant est généralement une dépense :", ["Fixe", "Variable", "Occasionnelle"], "b", "Son montant change d'un mois à l'autre selon les trajets et les prix."),
      q("I2-5", "Un écart entre budget prévu et réalisé signifie :", ["Que la méthode de budget choisie est inadaptée", "Qu'il faut reprendre le budget de zéro", "Une information pour ajuster la suite"], "c", "L'écart montre les dépenses réelles ; il sert à corriger les prévisions."),
    ],
  },
  {
    n: 3,
    module: 1,
    title: "L'épargne de précaution",
    minutes: 15,
    objective: "Comprendre le rôle d'une réserve disponible, les repères pour la dimensionner et où elle est généralement placée.",
    sections: [
      {
        heading: "À quoi sert-elle ?",
        body: "L'épargne de précaution est une réserve destinée aux imprévus : panne de voiture, frais médicaux, perte de revenus, réparation urgente. Sans elle, un imprévu se finance souvent par un découvert ou un crédit, qui coûtent des intérêts. Elle n'a pas vocation à rapporter beaucoup : sa qualité principale est d'être disponible immédiatement et de ne pas perdre de valeur nominale au moment où l'on en a besoin.",
      },
      {
        heading: "Quel montant ?",
        body: "Le repère souvent cité est de trois à six mois de dépenses courantes. Il s'ajuste selon la situation : un revenu irrégulier, un emploi précaire, des enfants à charge ou un véhicule indispensable plaident pour une réserve plus large ; un emploi stable et deux revenus dans le foyer peuvent permettre une réserve plus modeste. Elle se constitue progressivement, par versements réguliers, plutôt qu'en une seule fois.",
      },
      {
        heading: "Où la placer ?",
        body: "En France, elle est souvent placée sur des livrets réglementés (Livret A, LDDS, et LEP sous conditions de revenus) : capital disponible à tout moment, intérêts exonérés d'impôt et de prélèvements sociaux, taux fixé par les pouvoirs publics. En cas de défaillance bancaire, la garantie des dépôts couvre en principe les dépôts éligibles jusqu'à 100 000 € par client et établissement. Livret A, LDDS et LEP relèvent d'une garantie de l'État distincte, mise en œuvre par le FGDR. Ces garanties ne couvrent pas les pertes de marché. Placée en bourse, cette réserve pourrait subir une baisse au moment précis où elle devient nécessaire.",
      },
    ],
    example:
      "Exemple fictif : les dépenses courantes de Léa sont de 1 400 € par mois. Une réserve de trois à six mois représente 4 200 € à 8 400 €. En versant 200 € par mois, elle atteint le bas de la fourchette en 21 mois.",
    keyPoints: [
      "L'épargne de précaution finance les imprévus sans recourir au crédit.",
      "Le repère courant est de trois à six mois de dépenses, à ajuster selon la situation.",
      "Sa qualité principale est la disponibilité, pas le rendement.",
      "Les dépôts éligibles et les livrets réglementés Livret A, LDDS, LEP relèvent de garanties distinctes en France.",
    ],
    limits: [
      "Le taux des livrets réglementés évolue : il peut être inférieur à l'inflation sur certaines périodes.",
      "Le bon montant dépend de la situation de chacun ; le repère de trois à six mois n'est pas une règle.",
    ],
    sources: [BDF, { label: "Service-Public — Livret A", url: "https://www.service-public.gouv.fr/particuliers/vosdroits/F2365" }, { label: "FGDR — connaître les garanties", url: "https://www.garantiedesdepots.fr/fr/connaitre-vos-garanties" }, IEFP],
    quiz: [
      q("I3-1", "La qualité principale d'une épargne de précaution est :", ["Un rendement supérieur à l'inflation", "La disponibilité immédiate", "Un avantage fiscal à l'entrée"], "b", "Elle doit pouvoir être mobilisée tout de suite, sans perte de valeur nominale."),
      q("I3-2", "Le repère souvent cité pour son montant est :", ["Trois à six mois de dépenses courantes", "Douze mois de salaire net, au minimum", "Un mois de dépenses courantes, pas plus"], "a", "Trois à six mois de dépenses, à adapter : revenu irrégulier ou charges familiales peuvent justifier plus."),
      q("I3-3", "Pourquoi éviter de placer cette réserve en actions ?", ["Les actions ne peuvent pas être revendues rapidement", "Les gains sur actions sont imposés chaque année", "Une baisse peut survenir au moment du besoin"], "c", "La valeur des actions varie ; l'imprévu peut arriver pendant une baisse."),
      q("I3-4", "Jusqu'à quel montant les dépôts bancaires sont-ils couverts par le FGDR ?", ["70 000 € par déposant et par banque", "100 000 € par déposant et par banque", "100 000 € par déposant, toutes banques confondues"], "b", "La garantie des dépôts couvre jusqu'à 100 000 € par déposant et par établissement."),
      q("I3-5", "Les intérêts du Livret A sont :", ["Exonérés d'impôt et de prélèvements sociaux", "Soumis aux seuls prélèvements sociaux, sans impôt", "Soumis au prélèvement forfaitaire unique"], "a", "Le Livret A est exonéré d'impôt sur le revenu et de prélèvements sociaux."),
    ],
  },
  {
    n: 4,
    module: 1,
    title: "Inflation et pouvoir d'achat",
    minutes: 15,
    objective: "Comprendre ce que mesure l'inflation, son effet sur l'épargne et la différence entre rendement nominal et réel.",
    sections: [
      {
        heading: "Ce que mesure l'inflation",
        body: "L'inflation est la hausse générale et durable des prix. En France, l'INSEE la mesure avec l'indice des prix à la consommation, calculé à partir d'un panier de biens et services représentatif. Une inflation de 3 % sur un an signifie qu'en moyenne, ce panier coûte 3 % plus cher qu'un an auparavant. Chaque foyer vit une inflation un peu différente selon ce qu'il consomme (loyer, énergie, alimentation, transport).",
      },
      {
        heading: "Nominal et réel",
        body: "Le rendement nominal est le taux affiché d'un placement. Le rendement réel en retire l'inflation : approximativement, rendement réel ≈ rendement nominal − inflation. Un livret à 2 % lorsque l'inflation est à 3 % fait baisser le pouvoir d'achat de l'épargne d'environ 1 % par an, même si le montant en euros augmente. À l'inverse, une inflation faible rend un rendement modeste plus intéressant en termes réels.",
      },
      {
        heading: "Effets sur les dettes et les revenus",
        body: "L'inflation n'a pas que des effets négatifs. Pour un emprunteur à taux fixe, elle allège le poids réel des mensualités si ses revenus progressent. Pour un épargnant, elle grignote la valeur des sommes non rémunérées. Les salaires, pensions et loyers peuvent être indexés, mais souvent avec retard ou partiellement. Comprendre ces mécanismes aide à lire les taux affichés avec recul.",
      },
    ],
    example:
      "Exemple fictif : 10 000 € placés à 2 % deviennent 10 200 € en un an. Si les prix ont augmenté de 3 %, il faudrait 10 300 € pour acheter le même panier qu'au départ : le pouvoir d'achat de cette épargne a reculé d'environ 1 %.",
    keyPoints: [
      "L'inflation est la hausse générale des prix, mesurée en France par l'INSEE.",
      "Rendement réel ≈ rendement nominal − inflation.",
      "Un montant qui augmente en euros peut perdre du pouvoir d'achat.",
      "Pour un emprunteur à taux fixe, l'inflation peut alléger le poids réel de la dette.",
    ],
    limits: [
      "La formule rendement réel ≈ nominal − inflation est une approximation, valable pour des taux faibles.",
      "L'inflation passée ne permet pas de connaître l'inflation future.",
    ],
    sources: [INSEE, IEFP, AMF],
    quiz: [
      q("I4-1", "En France, l'inflation est principalement mesurée par :", ["La Banque centrale européenne seule", "L'INSEE, via l'indice des prix", "La Banque de France, via le taux d'usure"], "b", "L'INSEE calcule l'indice des prix à la consommation à partir d'un panier représentatif."),
      q("I4-2", "Un placement à 2 % avec une inflation de 3 % donne un rendement réel d'environ :", ["−1 %", "+1 %", "+2 %"], "a", "2 % − 3 % ≈ −1 % : le pouvoir d'achat recule."),
      q("I4-3", "Le rendement nominal est :", ["Le rendement après inflation", "Le taux affiché du placement", "Le rendement après impôts"], "b", "C'est le taux affiché, avant prise en compte de l'inflation."),
      q("I4-4", "Pour un emprunteur à taux fixe dont le revenu suit les prix, l'inflation :", ["Fait augmenter ses mensualités en euros", "Réduit le capital restant dû", "Allège le poids réel de ses mensualités"], "c", "Les mensualités restent identiques en euros alors que les revenus progressent."),
      q("I4-5", "L'inflation de l'année passée permet-elle de connaître celle de l'année prochaine ?", ["Oui, elle se reproduit d'une année sur l'autre", "Non, elle peut changer", "Oui, elle est fixée chaque année par l'État"], "b", "L'inflation dépend de nombreux facteurs et varie dans le temps."),
    ],
  },
];
