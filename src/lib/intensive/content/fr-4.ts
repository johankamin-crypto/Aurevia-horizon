/** Module 4 — Les marchés financiers (cours 13 à 16). Exemples fictifs. */
import { q, type IntensiveLesson } from "../types.ts";

const AMF = { label: "AMF — espace épargnants", url: "https://www.amf-france.org/fr/espace-epargnants" };
const IEFP = { label: "La finance pour tous (IEFP)", url: "https://www.lafinancepourtous.com" };
const ESMA = { label: "ESMA — investisseurs", url: "https://www.esma.europa.eu" };

export const LESSONS_FR_4: IntensiveLesson[] = [
  {
    n: 13,
    module: 4,
    title: "Les actions : devenir copropriétaire d'une entreprise",
    minutes: 15,
    objective: "Comprendre ce qu'est une action, d'où viennent ses gains et ses pertes possibles, et comment se forme son prix.",
    sections: [
      {
        heading: "Ce qu'est une action",
        body: "Une action est une part du capital d'une entreprise. Son détenteur, l'actionnaire, est copropriétaire de la société à hauteur de ses actions. Il peut voter en assemblée générale et percevoir une part des bénéfices distribués, appelée dividende, lorsque l'entreprise décide d'en verser. Rien n'oblige une société à verser un dividende, et son montant peut baisser ou être supprimé d'une année à l'autre.",
      },
      {
        heading: "Comment se forme le prix",
        body: "Sur un marché boursier, le prix d'une action résulte de la rencontre entre ordres d'achat et ordres de vente. Il reflète les anticipations des investisseurs sur les résultats futurs de l'entreprise, les taux d'intérêt, la conjoncture et le sentiment général. Il peut donc s'éloigner durablement de ce que certains estiment être sa valeur. Le prix change en continu pendant les heures de cotation.",
      },
      {
        heading: "Gains et pertes possibles",
        body: "Le résultat pour l'actionnaire combine la variation du cours (plus-value ou moins-value) et les dividendes éventuels. La perte peut aller jusqu'à la totalité de la somme investie si l'entreprise fait faillite, pour une action achetée au comptant, sans levier. Les frais peuvent s'ajouter ; emprunt, vente à découvert et produits dérivés ont d'autres risques. Indicateurs courants : le bénéfice par action, le ratio cours sur bénéfice (souvent appelé PER, sans rapport avec le plan d'épargne retraite du cours 17) et le rendement du dividende. Ce sont des outils de lecture, pas des signaux.",
      },
    ],
    example:
      "Exemple fictif : 20 actions sont achetées à 50 € (1 000 €). Un dividende de 1,50 € par action est versé (30 €). Un an plus tard, l'action cote 46 €. Résultat avant frais et impôts : (46 − 50) × 20 + 30 = −50 €, soit −5 %.",
    keyPoints: [
      "Une action est une part du capital d'une entreprise.",
      "Le dividende n'est jamais obligatoire et peut baisser ou disparaître.",
      "Le prix reflète des anticipations et varie en continu.",
      "Une action achetée sans levier peut perdre toute sa valeur ; les frais sont distincts.",
    ],
    limits: [
      "Les indicateurs comme le PER se lisent en comparaison et ne disent pas si une action va monter ou baisser.",
      "Ce cours ne cite aucune entreprise et ne constitue pas une recommandation.",
    ],
    sources: [AMF, IEFP],
    quiz: [
      q("I13-1", "Détenir une action, c'est :", ["Prêter de l'argent à une entreprise", "Détenir une part de son capital", "Détenir une part de ses dettes"], "b", "L'actionnaire est copropriétaire de la société à hauteur de ses actions."),
      q("I13-2", "Le dividende est :", ["Versé chaque année, quel que soit le résultat", "Fixé par l'AMF pour chaque société", "Distribué si l'entreprise le décide"], "c", "Rien n'oblige une entreprise à en verser, et son montant peut varier."),
      q("I13-3", "Pour une action achetée au comptant sans levier, la perte maximale hors frais est :", ["La somme investie", "Le double de la somme investie", "Sans limite"], "a", "En cas de faillite, l'action peut perdre toute sa valeur, mais pas davantage."),
      q("I13-4", "Le prix d'une action résulte :", ["D'une décision de l'AMF prise chaque matin", "De la rencontre des ordres d'achat et de vente", "Du montant du dernier dividende versé aux actionnaires"], "b", "L'offre et la demande sur le marché fixent le prix en continu."),
      q("I13-5", "Dans l'exemple, quel est le résultat avant frais et impôts ?", ["+30 €", "−80 €", "−50 €"], "c", "Moins-value de 80 € compensée en partie par 30 € de dividendes : −50 €."),
    ],
  },
  {
    n: 14,
    module: 4,
    title: "Les obligations et le lien avec les taux",
    minutes: 15,
    objective: "Comprendre ce qu'est une obligation, les risques qu'elle comporte et pourquoi son prix varie avec les taux d'intérêt.",
    sections: [
      {
        heading: "Prêter à un émetteur",
        body: "Une obligation est un titre de dette : l'investisseur prête de l'argent à un État ou à une entreprise. En échange, l'émetteur prévoit de verser des intérêts réguliers, appelés coupons, et de rembourser le capital à l'échéance. Contrairement à l'actionnaire, l'obligataire n'est pas propriétaire de l'entreprise, mais il est en principe remboursé avant les actionnaires en cas de difficulté.",
      },
      {
        heading: "Le risque de crédit",
        body: "Le premier risque est que l'émetteur ne puisse pas payer les coupons ou rembourser le capital : c'est le risque de crédit, ou de défaut. Des agences de notation évaluent ce risque avec des notes allant de AAA aux catégories spéculatives. Un émetteur jugé plus fragile doit généralement offrir un taux plus élevé pour trouver des prêteurs. Un taux élevé signale donc souvent un risque plus élevé.",
      },
      {
        heading: "Prix et taux évoluent en sens inverse",
        body: "Une obligation peut être revendue avant l'échéance sur le marché. Si les taux d'intérêt montent, les nouvelles obligations rapportent davantage : les anciennes, moins rémunératrices, voient leur prix baisser. Si les taux baissent, c'est l'inverse. Cette sensibilité est d'autant plus forte que l'échéance est lointaine. Conservée jusqu'à l'échéance sans défaut de l'émetteur, l'obligation est remboursée à sa valeur prévue.",
      },
    ],
    example:
      "Exemple fictif : une obligation de 1 000 € verse un coupon de 3 % (30 € par an) pendant 5 ans. Si les taux de marché passent à 5 %, un acheteur peut obtenir 50 € par an ailleurs : pour que l'ancienne obligation reste attractive, son prix de revente descend, ici vers 910 € environ.",
    keyPoints: [
      "Une obligation est un prêt à un État ou à une entreprise.",
      "Le risque de crédit est le risque que l'émetteur ne rembourse pas.",
      "Un taux plus élevé signale souvent un risque de crédit plus élevé.",
      "Quand les taux montent, le prix des obligations existantes baisse, et inversement.",
    ],
    limits: [
      "Les notes des agences sont des opinions et peuvent être révisées.",
      "Les fonds obligataires n'ont pas d'échéance unique : leur valeur ne revient pas mécaniquement à un montant prévu.",
    ],
    sources: [AMF, IEFP],
    quiz: [
      q("I14-1", "Détenir une obligation, c'est :", ["Être actionnaire de l'émetteur", "Avoir prêté de l'argent à un émetteur", "Détenir une part d'un fonds immobilier"], "b", "L'obligataire est un prêteur, pas un propriétaire."),
      q("I14-2", "Le coupon d'une obligation est :", ["L'intérêt versé par l'émetteur", "Le prix de revente sur le marché", "La note attribuée par une agence"], "a", "C'est l'intérêt prévu, versé périodiquement."),
      q("I14-3", "Si les taux d'intérêt du marché montent, le prix des obligations existantes :", ["Monte", "Ne change pas", "Baisse"], "c", "Les nouvelles émissions rapportent plus : les anciennes perdent de la valeur à la revente."),
      q("I14-4", "Un émetteur jugé plus fragile doit en général :", ["Offrir un taux plus faible", "Offrir un taux plus élevé", "Rembourser plus tôt"], "b", "Il compense le risque de défaut par une rémunération plus élevée."),
      q("I14-5", "La sensibilité du prix aux taux est plus forte quand :", ["L'échéance est lointaine", "L'échéance est proche, dans moins d'un an", "Le coupon versé chaque année est élevé"], "a", "Plus l'échéance est éloignée, plus le prix réagit aux variations de taux."),
    ],
  },
  {
    n: 15,
    module: 4,
    title: "Fonds d'investissement et ETF",
    minutes: 15,
    objective: "Comprendre le principe d'un fonds, la gestion active et passive, et le fonctionnement d'un ETF.",
    sections: [
      {
        heading: "Le principe d'un fonds",
        body: "Un fonds d'investissement (OPCVM, FCP, SICAV) regroupe l'argent de nombreux épargnants pour l'investir dans un ensemble de titres selon une politique définie. Chaque épargnant détient des parts dont la valeur, la valeur liquidative, suit celle des titres détenus. Le fonds permet d'accéder à une diversification difficile à construire seul avec de petits montants. Les actifs du fonds sont séparés de ceux de la société de gestion.",
      },
      {
        heading: "Gestion active et gestion passive",
        body: "En gestion active, un gérant choisit les titres dans l'objectif de faire mieux qu'un indice de référence ; ses frais sont généralement plus élevés et, d'après les études comparatives publiées régulièrement, une majorité de fonds actifs fait moins bien que son indice sur longue période, frais déduits. En gestion passive (ou indicielle), le fonds cherche à reproduire un indice, comme un indice des grandes entreprises européennes ou mondiales, avec des frais plus faibles.",
      },
      {
        heading: "L'ETF",
        body: "Un ETF est un fonds dont les parts s'échangent en bourse. Un ETF indiciel (ou tracker) cherche à suivre un indice ; un ETF actif suit une politique déterminée par un gérant. L'ETF indiciel peut répliquer l'indice par détention de titres (réplication physique) ou via un contrat d'échange (réplication synthétique). La cotation peut différer de la valeur liquidative. Repères de lecture : stratégie, frais, écart de suivi le cas échéant, devise, taille et distribution ou capitalisation.",
      },
    ],
    example:
      "Exemple fictif : deux fonds suivent le même indice. L'un a 0,20 % de frais courants, l'autre 1,80 %. Sur 10 000 € et 20 ans, avec une progression identique de l'indice de 5 % par an, l'écart de frais représente environ 6 800 € de différence finale (environ 25 500 € contre 18 800 €).",
    keyPoints: [
      "Un fonds mutualise l'épargne pour l'investir dans un ensemble de titres.",
      "Gestion active : chercher à battre un indice, avec des frais plus élevés.",
      "Gestion passive : reproduire un indice, avec des frais plus faibles.",
      "Un ETF est un fonds coté, indiciel ou actif, dont les frais et la stratégie figurent dans sa documentation.",
    ],
    limits: [
      "Un ETF indiciel est exposé à la baisse comme à la hausse de son indice. Les produits à levier ou inverses ont des mécanismes particuliers et ne suivent pas forcément la variation cumulée de l'indice.",
      "Le calcul de l'exemple suppose une progression constante, ce qui n'arrive pas sur les marchés.",
    ],
    sources: [{ label: "AMF — comprendre les ETF", url: "https://www.amf-france.org/fr/espace-epargnants/comprendre-les-produits-financiers/placements-collectifs/trackers-etf" }, ESMA, IEFP],
    quiz: [
      q("I15-1", "La valeur liquidative d'un fonds est :", ["La valeur d'une part du fonds", "Le montant minimum à investir", "Le total des frais annuels"], "a", "Elle suit la valeur des titres détenus par le fonds."),
      q("I15-2", "La gestion passive cherche à :", ["Battre l'indice grâce au choix des titres", "Reproduire un indice", "Limiter les baisses grâce à la sélection"], "b", "Un fonds indiciel réplique un indice, avec des frais en général plus faibles."),
      q("I15-3", "Un ETF se distingue d'un fonds classique car il :", ["Ne prélève jamais de frais de gestion", "Protège le capital investi", "Est coté et s'échange en séance"], "c", "Il s'achète et se vend comme une action, pendant les heures de cotation."),
      q("I15-4", "La réplication synthétique passe par :", ["L'achat de tous les titres de l'indice", "Un contrat d'échange avec une banque", "Une sélection des meilleurs titres"], "b", "Le fonds obtient la performance de l'indice via un contrat d'échange (swap)."),
      q("I15-5", "Dans l'exemple, d'où vient l'écart d'environ 6 800 € ?", ["De la seule différence de frais", "D'un écart de suivi de l'indice", "D'une différence de fiscalité"], "a", "Les deux fonds suivent le même indice ; seuls les frais diffèrent."),
    ],
  },
  {
    n: 16,
    module: 4,
    title: "Les frais et leur effet sur la durée",
    minutes: 15,
    objective: "Identifier les différents frais d'un placement et mesurer leur effet cumulé.",
    sections: [
      {
        heading: "Les familles de frais",
        body: "On distingue les frais d'entrée (sur versement ou souscription), les frais de courtage (à chaque ordre de bourse), les frais courants annuels d'un fonds, les frais de gestion d'un contrat ou d'un mandat, les droits de garde du compte et les éventuels frais de sortie ou d'arbitrage. Certains sont visibles sur le relevé, d'autres sont prélevés directement dans la valeur du fonds et passent plus inaperçus.",
      },
      {
        heading: "Où les trouver",
        body: "Le document d'informations clés (DIC) d'un produit présente ses coûts et leur effet sur le rendement selon plusieurs durées de détention. La grille tarifaire de l'établissement détaille courtage et droits de garde. Chaque année, les établissements doivent communiquer un récapitulatif des coûts et frais supportés. Comparer deux produits suppose d'additionner l'ensemble des frais, pas seulement le plus visible.",
      },
      {
        heading: "L'effet cumulé",
        body: "Les frais se prélèvent chaque année, que le placement monte ou baisse. Ils réduisent aussi la somme qui produit des intérêts composés : leur effet croît donc avec la durée. Un écart de 1 point de frais annuels peut représenter une part importante du gain final sur 20 ou 30 ans. Les frais sont l'un des rares paramètres connus à l'avance, contrairement aux performances futures.",
      },
    ],
    example:
      "Exemple fictif : 200 € versés chaque mois pendant 25 ans (60 000 € au total), avec une progression brute de 5 % par an. Avec 0,5 % de frais annuels, le capital final est d'environ 109 000 € ; avec 2 %, d'environ 88 700 €. L'écart de frais représente environ 20 000 €.",
    keyPoints: [
      "Frais d'entrée, courtage, frais courants, droits de garde, frais de gestion : chaque famille compte.",
      "Le DIC présente les coûts et leur effet selon la durée de détention.",
      "Les frais réduisent la base qui produit des intérêts composés.",
      "Les frais sont connus à l'avance, contrairement aux performances.",
    ],
    limits: [
      "Des frais bas ne rendent pas un produit adapté à une situation : le risque et l'horizon comptent aussi.",
      "Les montants de l'exemple supposent une progression régulière, irréaliste sur les marchés.",
    ],
    sources: [AMF, ESMA, IEFP],
    quiz: [
      q("I16-1", "Les frais courants d'un fonds sont :", ["Prélevés dans la valeur du fonds", "Facturés à part sur le relevé", "Payés une seule fois, à l'entrée"], "a", "Ils réduisent la valeur liquidative et passent souvent inaperçus."),
      q("I16-2", "Quel document présente les coûts d'un produit selon la durée de détention ?", ["La grille tarifaire de la banque", "Le document d'informations clés (DIC)", "Le relevé de compte envoyé chaque année"], "b", "Le DIC présente les coûts et leur effet sur le rendement."),
      q("I16-3", "Pourquoi l'effet des frais augmente-t-il avec la durée ?", ["Parce que les frais augmentent chaque année", "Parce que la performance baisse avec le temps", "Parce qu'ils réduisent la base qui capitalise"], "c", "Chaque euro prélevé ne produit plus d'intérêts les années suivantes."),
      q("I16-4", "Les frais sont prélevés :", ["Seulement les années de hausse", "Que le placement monte ou baisse", "Seulement au moment de la sortie du placement"], "b", "Ils s'appliquent chaque année, quelle que soit la performance."),
      q("I16-5", "Parmi ces éléments, lequel est connu à l'avance ?", ["Les frais", "La performance future", "L'inflation future"], "a", "Les frais figurent dans les documents ; les performances futures sont inconnues."),
    ],
  },
];
