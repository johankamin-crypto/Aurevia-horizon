/**
 * Les 8 cours d'Aurevia Horizon — contenu pédagogique statique et versionné.
 *
 * ⚠ Ce fichier contient les BONNES RÉPONSES des quiz. Il ne doit être importé
 * que par du code serveur (voir catalog.ts, protégé par `server-only`).
 * Les composants client ne reçoivent que publicQuiz() (sans réponses).
 *
 * Exemples chiffrés : fictifs et pédagogiques. Faits réglementaires vérifiés le
 * 17/12/2026 (service-public.gouv.fr, AMF, ESMA, DC/BR) — à revoir à chaque version.
 */
import type { CourseCode } from "../domain/enums.ts";
import type { GlossaryId } from "./glossary.data.ts";

export const CONTENT_VERSION = "2026-12-26";

export type BlockId = "0" | "A" | "B" | "C";

export interface QuizOption {
  id: string;
  label: string;
}

export interface QuizQuestion {
  id: string;
  prompt: string;
  options: QuizOption[];
  correct: string;
  explanation: string;
}

export interface Course {
  code: CourseCode;
  slug: string;
  block: BlockId;
  title: string;
  minutes: number;
  summary: string;
  keyPoints: string[];
  limits: string[];
  glossary: GlossaryId[];
  sources: Array<{ label: string; url: string }>;
  quiz: [QuizQuestion, QuizQuestion, QuizQuestion];
}

export const BLOCKS: ReadonlyArray<{ id: BlockId; title: string; subtitle: string }> = [
  { id: "0", title: "Bloc 0 — Fondations", subtitle: "Risques, horizon et bases de l'éducation financière" },
  { id: "A", title: "Bloc A — Marchés américains", subtitle: "Fonctionnement, devise USD, styles et lecture factuelle" },
  { id: "B", title: "Bloc B — Europe et PEA", subtitle: "Euronext, cadre du PEA, ETF éligibles" },
  { id: "C", title: "Bloc C — BRVM et Afrique de l'Ouest", subtitle: "XOF, SGI, T+2, dividendes et liquidité" },
];

export const COURSES: readonly Course[] = [
  // ------------------------------------------------------------------ BLOC 0
  {
    code: "0.1",
    slug: "0-1",
    block: "0",
    title: "Risques, avantages et inconvénients d'investir",
    minutes: 6,
    summary:
      "Investir en bourse, c'est détenir des parts d'entreprises ou de fonds dont la valeur varie chaque jour. Un rendement potentiellement plus élevé que celui d'un livret va de pair avec un risque de perte. Ce cours présente cinq notions qui encadrent toute réflexion : perte en capital, volatilité, liquidité, horizon et discipline.",
    keyPoints: [
      "Perte en capital : la valeur d'un placement en actions peut baisser durablement, jusqu'à passer sous la somme investie.",
      "Volatilité : ampleur des variations de prix. Une forte volatilité implique des écarts importants, à la hausse comme à la baisse, sur de courtes périodes.",
      "Liquidité : facilité avec laquelle un titre s'achète ou se vend rapidement sans faire bouger son prix. Un titre peu échangé peut être difficile à vendre au prix espéré.",
      "Horizon : durée pendant laquelle l'argent peut rester placé sans en avoir besoin. Un horizon long donne du temps, mais ne garantit jamais qu'une perte sera récupérée.",
      "Discipline : des règles écrites à l'avance (montant, fréquence, critère de révision) limitent les décisions prises sous le coup de l'émotion.",
      "Avantages possibles : participation à l'activité des entreprises, dividendes éventuels, diversification. Inconvénients : incertitude, frais, fiscalité, temps de suivi.",
    ],
    limits: [
      "Les performances passées ne préjugent pas des performances futures.",
      "La diversification réduit certains risques spécifiques mais pas le risque de marché dans son ensemble.",
      "Ce cours n'indique pas si investir vous convient, ni pour quel montant : cela dépend de votre situation personnelle.",
    ],
    glossary: ["perte_capital", "volatilite", "liquidite", "horizon", "trading", "action"],
    sources: [
      { label: "AMF — espace épargnants", url: "https://www.amf-france.org" },
      { label: "La finance pour tous (IEFP)", url: "https://www.lafinancepourtous.com" },
    ],
    quiz: [
      {
        id: "0.1-q1",
        prompt: "Que signifie « perte en capital » ?",
        options: [
          { id: "a", label: "Les frais de courtage payés à chaque ordre" },
          { id: "b", label: "La valeur du placement peut devenir inférieure à la somme investie" },
          { id: "c", label: "La baisse du pouvoir d'achat due uniquement à l'inflation" },
        ],
        correct: "b",
        explanation: "La perte en capital désigne une valeur de placement inférieure à la mise de départ. Les frais et l'inflation sont d'autres effets, distincts.",
      },
      {
        id: "0.1-q2",
        prompt: "Un titre est dit « peu liquide » lorsque…",
        options: [
          { id: "a", label: "Il verse peu de dividendes" },
          { id: "b", label: "Son prix ne varie jamais" },
          { id: "c", label: "Il s'échange en faibles volumes, ce qui peut rendre la vente difficile au prix attendu" },
        ],
        correct: "c",
        explanation: "La liquidité mesure la facilité d'échange. Un titre peu liquide peut s'exécuter partiellement ou loin du dernier cours.",
      },
      {
        id: "0.1-q3",
        prompt: "À quoi sert de fixer à l'avance un critère de révision ?",
        options: [
          { id: "a", label: "À limiter les décisions prises sous l'effet de l'émotion" },
          { id: "b", label: "À supprimer le risque de baisse" },
          { id: "c", label: "À connaître le prix futur du titre" },
        ],
        correct: "a",
        explanation: "Une règle écrite à l'avance aide à décider avec méthode. Elle ne supprime aucun risque et ne prédit rien.",
      },
    ],
  },
  {
    code: "0.2",
    slug: "0-2",
    block: "0",
    title: "Bases de l'éducation financière",
    minutes: 7,
    summary:
      "Avant tout placement risqué, quelques bases : connaître son budget, constituer une épargne de précaution, comprendre les intérêts composés, mesurer l'effet cumulé des frais et ne jamais additionner des montants exprimés dans des devises différentes.",
    keyPoints: [
      "Budget : distinguer revenus, dépenses fixes et dépenses variables pour connaître la somme réellement disponible chaque mois.",
      "Épargne de précaution : une réserve facilement disponible pour les imprévus, séparée des placements risqués. La protection du capital, les délais de retrait et l'inflation sont trois éléments distincts.",
      "Intérêts composés : les gains réinvestis produisent eux-mêmes des gains. 1 000 € à un taux fictif de 5 % valent 1 050 € après un an, puis 1 102,50 € après deux ans.",
      "Frais et friction : courtage, frais courants des fonds, écart achat/vente, frais de change… se cumulent. Exemple simplifié : si 1 % de la valeur est prélevé en fin de chaque année, sur 10 ans il reste environ 90,4 % de la valeur qu'aurait eue le même placement sans ces frais.",
      "Séparation des devises : 300 EUR et 200 USD ne font pas « 500 ». Additionner sans conversion datée fausse la lecture ; c'est pourquoi le Journal affiche des totaux séparés par devise.",
    ],
    limits: [
      "Les taux utilisés sont fictifs et servent uniquement à illustrer les calculs.",
      "Le montant adapté pour une épargne de précaution dépend de chaque situation (charges, stabilité des revenus).",
      "Les frais réels varient selon les établissements : consultez les documents tarifaires.",
    ],
    glossary: ["budget", "epargne_precaution", "interets_composes", "inflation", "ter", "xof"],
    sources: [
      { label: "La finance pour tous (IEFP)", url: "https://www.lafinancepourtous.com" },
      { label: "Banque de France — éducation financière", url: "https://www.mesquestionsdargent.fr" },
    ],
    quiz: [
      {
        id: "0.2-q1",
        prompt: "À quoi sert principalement l'épargne de précaution ?",
        options: [
          { id: "a", label: "À obtenir le rendement le plus élevé possible" },
          { id: "b", label: "À faire face aux imprévus sans devoir vendre des placements au mauvais moment" },
          { id: "c", label: "À passer des ordres de bourse plus rapidement" },
        ],
        correct: "b",
        explanation: "Elle sert de coussin de sécurité, disponible tout de suite, pour ne pas dépendre de la valeur des placements risqués.",
      },
      {
        id: "0.2-q2",
        prompt: "1 000 € placés à un taux fictif de 5 % par an, intérêts réinvestis, valent après 2 ans :",
        options: [
          { id: "a", label: "1 100 €" },
          { id: "b", label: "1 105 €" },
          { id: "c", label: "1 102,50 €" },
        ],
        correct: "c",
        explanation: "1 000 × 1,05 = 1 050 € la 1re année, puis 1 050 × 1,05 = 1 102,50 €. Les 2,50 € de plus viennent des intérêts sur les intérêts.",
      },
      {
        id: "0.2-q3",
        prompt: "Vous notez 300 EUR et 200 USD dans votre journal. Quelle présentation est correcte ?",
        options: [
          { id: "a", label: "Un total de 500" },
          { id: "b", label: "300 EUR et 200 USD, présentés séparément" },
          { id: "c", label: "Un total de 500 EUR" },
        ],
        correct: "b",
        explanation: "Deux devises ne s'additionnent pas sans taux de change daté. Les présenter séparément évite une erreur de lecture.",
      },
    ],
  },

  // ------------------------------------------------------------------ BLOC A
  {
    code: "A1",
    slug: "a1",
    block: "A",
    title: "Fonctionnement des marchés américains",
    minutes: 7,
    summary:
      "Les actions américaines se négocient principalement sur le NYSE et le Nasdaq, en dollars (USD). Des indices comme le S&P 500, le Nasdaq Composite ou le Dow Jones résument l'évolution d'un panier d'actions. Pour un investisseur en euros, la valeur d'une ligne dépend aussi du taux de change EUR/USD.",
    keyPoints: [
      "Bourses : NYSE et Nasdaq, ouvertes de 9 h 30 à 16 h, heure de New York (15 h 30 – 22 h à Paris la plupart de l'année ; l'écart change quelques semaines par an lors des passages à l'heure d'été).",
      "Indices : S&P 500 (environ 500 grandes entreprises, pondéré par la capitalisation), Nasdaq Composite (forte présence technologique), Dow Jones Industrial Average (30 valeurs, pondéré par le prix).",
      "Devise : la cotation se fait en USD. Si le dollar baisse face à l'euro, la valeur en euros d'une ligne baisse même si son cours en dollars ne bouge pas.",
      "Règlement-livraison : T+1 aux États-Unis depuis mai 2024 (titres et fonds échangés un jour ouvré après la négociation).",
      "Enveloppe : les actions américaines ne sont pas éligibles au PEA ; elles se détiennent en général sur un compte-titres ordinaire (CTO). Les dividendes subissent une retenue à la source dont le taux dépend de la convention fiscale et des formalités.",
      "Horizons : une même entreprise peut être analysée à court, moyen ou long terme ; les risques pris en compte ne sont pas les mêmes.",
    ],
    limits: [
      "Le risque de change s'ajoute au risque de marché pour un investisseur en euros.",
      "Les horaires et jours fériés américains diffèrent des calendriers européens.",
      "La fiscalité des dividendes étrangers dépend de votre situation : vérifiez auprès de votre établissement ou de l'administration fiscale.",
    ],
    glossary: ["indice", "reglement_t2", "irvm", "horizon", "cours", "cto"],
    sources: [
      { label: "Investor.gov (SEC) — notions de base", url: "https://www.investor.gov" },
      { label: "SEC — base EDGAR", url: "https://www.sec.gov/edgar" },
    ],
    quiz: [
      {
        id: "A1-q1",
        prompt: "En quelle devise cotent les actions sur le NYSE ?",
        options: [
          { id: "a", label: "En dollars américains (USD)" },
          { id: "b", label: "En euros (EUR)" },
          { id: "c", label: "Dans la devise de l'investisseur" },
        ],
        correct: "a",
        explanation: "La cotation se fait en USD ; la conversion vers l'euro ajoute un effet de change.",
      },
      {
        id: "A1-q2",
        prompt: "Le cours d'une action reste stable en dollars, mais le dollar baisse face à l'euro. En euros, la valeur de la ligne…",
        options: [
          { id: "a", label: "Augmente" },
          { id: "b", label: "Baisse" },
          { id: "c", label: "Ne change pas" },
        ],
        correct: "b",
        explanation: "Chaque dollar vaut moins d'euros : la même quantité de dollars représente donc une valeur plus faible en euros.",
      },
      {
        id: "A1-q3",
        prompt: "Le S&P 500 est…",
        options: [
          { id: "a", label: "Une bourse américaine" },
          { id: "b", label: "Une action unique" },
          { id: "c", label: "Un indice regroupant environ 500 grandes entreprises américaines" },
        ],
        correct: "c",
        explanation: "C'est un indice : un panier qui résume l'évolution d'environ 500 grandes sociétés cotées aux États-Unis.",
      },
    ],
  },
  {
    code: "A2",
    slug: "a2",
    block: "A",
    title: "Styles de gestion, valorisation et lecture factuelle des dossiers US",
    minutes: 8,
    summary:
      "Les styles « croissance », « valeur », « dividende » ou la gestion passive reflètent des approches différentes, chacune avec ses phases favorables et défavorables. Les ratios de valorisation comparent un prix à des données comptables, mais aucun ratio isolé ne dit si un titre est cher. La lecture factuelle s'appuie d'abord sur les documents officiels déposés auprès de la SEC.",
    keyPoints: [
      "Croissance : entreprises dont le chiffre d'affaires progresse vite, souvent valorisées à des multiples élevés et sensibles aux déceptions.",
      "Valeur (value) : entreprises valorisées à des multiples plus faibles, parfois en raison de difficultés réelles.",
      "Gestion passive (fonds indiciel) ou active (sélection par un gérant) : la seconde coûte en général plus cher et ne fait pas systématiquement mieux que son indice.",
      "PER = cours ÷ bénéfice par action. Un bénéfice nul ou négatif rend ce ratio peu interprétable. Il se compare dans un même secteur et dans le temps ; d'autres repères existent (valeur d'entreprise / résultat opérationnel avant amortissements, rendement du dividende).",
      "Sources primaires : sur EDGAR, les sociétés américaines utilisent notamment le 10-K annuel, le 10-Q trimestriel et le 8-K pour les événements importants. Certains émetteurs étrangers utilisent le 20-F annuel et le 6-K. Les faits publiés sont distincts des estimations et des opinions.",
      "Risques concrets à lire : concentration de clients, endettement, dilution (émission de nouvelles actions), dépendance à un produit. Une condition d'invalidation chiffrée, fixée à l'avance, indique quand une thèse ne tient plus.",
    ],
    limits: [
      "Les ratios dépendent des normes comptables et de choix de présentation (bénéfice ajusté ou non).",
      "Les estimations des analystes peuvent se révéler fausses.",
      "Un style peut rester en retrait pendant plusieurs années.",
    ],
    glossary: ["per", "volatilite", "horizon", "performance", "dividende"],
    sources: [
      { label: "SEC — base EDGAR", url: "https://www.sec.gov/edgar" },
      { label: "Investor.gov (SEC)", url: "https://www.investor.gov" },
    ],
    quiz: [
      {
        id: "A2-q1",
        prompt: "Le PER se calcule comme…",
        options: [
          { id: "a", label: "Le cours divisé par le bénéfice par action" },
          { id: "b", label: "Le dividende divisé par le cours" },
          { id: "c", label: "Le chiffre d'affaires divisé par la dette" },
        ],
        correct: "a",
        explanation: "PER = cours ÷ bénéfice par action. Le dividende divisé par le cours donne le rendement du dividende.",
      },
      {
        id: "A2-q2",
        prompt: "Où trouver le rapport annuel officiel d'une société américaine soumise au reporting 10-K ?",
        options: [
          { id: "a", label: "Sur un forum de discussion" },
          { id: "b", label: "Dans le formulaire 10-K déposé auprès de la SEC (base EDGAR)" },
          { id: "c", label: "Dans une publicité de la société" },
        ],
        correct: "b",
        explanation: "Le 10-K est le document annuel réglementaire ; c'est une source primaire, contrairement aux forums ou aux contenus promotionnels.",
      },
      {
        id: "A2-q3",
        prompt: "Une « condition d'invalidation chiffrée » est…",
        options: [
          { id: "a", label: "Un objectif de gain" },
          { id: "b", label: "Une garantie donnée par l'entreprise" },
          { id: "c", label: "Un critère mesurable, fixé à l'avance, qui indique quand une thèse ne tient plus" },
        ],
        correct: "c",
        explanation: "Exemple : « la marge passe sous 4 % deux trimestres de suite ». Elle sert à réexaminer une thèse, pas à promettre un résultat.",
      },
    ],
  },

  // ------------------------------------------------------------------ BLOC B
  {
    code: "B1",
    slug: "b1",
    block: "B",
    title: "Marchés européens et cadre du PEA",
    minutes: 8,
    summary:
      "Euronext regroupe plusieurs bourses européennes (Paris, Amsterdam, Bruxelles, Lisbonne, Dublin, Milan, Oslo). Le PEA est une enveloppe française qui, sous conditions, offre un avantage fiscal après 5 ans. Les règles évoluent avec la loi : vérifiez-les toujours sur service-public.gouv.fr ou auprès de votre établissement.",
    keyPoints: [
      "Indices : CAC 40 (40 grandes valeurs de la Bourse de Paris), Euro Stoxx 50 (50 grandes valeurs de la zone euro).",
      "Règlement-livraison : T+2 dans l'Union européenne ; le passage à T+1 est fixé au 11 octobre 2027 par la réglementation européenne.",
      "PEA : un seul par personne majeure domiciliée fiscalement en France. Plafond de versements de 150 000 € pour un PEA classique, 20 000 € pour un majeur rattaché au foyer fiscal de ses parents (service-public.gouv.fr, vérifié en 2026).",
      "Titres éligibles : notamment certaines actions de sociétés européennes et les fonds qui respectent leurs conditions d'éligibilité, dont généralement un quota de 75 % de titres éligibles. La seule place de cotation ne suffit pas à établir l'éligibilité.",
      "Fiscalité : le délai de 5 ans commence au premier versement, date d'ouverture du plan, non à chaque achat. Avant 5 ans, un retrait entraîne en principe la clôture (exceptions prévues). Après 5 ans, les gains retirés sont en principe exonérés d'impôt sur le revenu ; les prélèvements sociaux restent dus.",
      "Horizon d'analyse : la règle des 5 ans favorise une lecture de long terme, mais l'horizon reste propre à chacun.",
    ],
    limits: [
      "Les plafonds et taux peuvent être modifiés par une loi de finances.",
      "Les cas particuliers (PEA-PME-ETI, PEA assurance, transfert, décès) ne sont pas couverts ici.",
      "Ce cours ne constitue pas un conseil fiscal.",
    ],
    glossary: ["pea", "cto", "indice", "reglement_t2", "horizon"],
    sources: [
      { label: "Service-public.gouv.fr — Plan d'épargne en actions", url: "https://www.service-public.gouv.fr/particuliers/vosdroits/F2385" },
      { label: "AMF — PEA", url: "https://www.amf-france.org/fr/le-mediateur/journal-de-bord-du-mediateur/dossiers-du-mois/pea-et-pea-pme-limportance-du-premier-versement-pour-valider-la-date-douverture" },
      { label: "ESMA — passage à T+1", url: "https://www.esma.europa.eu" },
    ],
    quiz: [
      {
        id: "B1-q1",
        prompt: "Quel est le plafond de versements d'un PEA classique (règle en vigueur en 2026, à vérifier) ?",
        options: [
          { id: "a", label: "75 000 €" },
          { id: "b", label: "150 000 €" },
          { id: "c", label: "300 000 €" },
        ],
        correct: "b",
        explanation: "150 000 € de versements pour un PEA classique (20 000 € pour un majeur rattaché au foyer fiscal de ses parents). Ce plafond porte sur les versements, pas sur la valeur du plan.",
      },
      {
        id: "B1-q2",
        prompt: "Que se passe-t-il en principe en cas de retrait avant la fin de la 5e année du PEA ?",
        options: [
          { id: "a", label: "Le plan est clôturé" },
          { id: "b", label: "Rien de particulier" },
          { id: "c", label: "Le plafond de versements double" },
        ],
        correct: "a",
        explanation: "Selon service-public.gouv.fr, tout retrait avant la fin de la 5e année entraîne en principe la clôture du plan (des exceptions existent).",
      },
      {
        id: "B1-q3",
        prompt: "Peut-on loger directement l'action d'une société américaine dans un PEA ?",
        options: [
          { id: "a", label: "Oui, toutes les actions cotées sont éligibles" },
          { id: "b", label: "Oui, si elle verse un dividende" },
          { id: "c", label: "Non : seuls les titres et fonds remplissant les conditions du PEA sont admis" },
        ],
        correct: "c",
        explanation: "Une action américaine n'est pas éligible. Certains ETF éligibles suivent pourtant des indices mondiaux : le cours B2 explique comment.",
      },
    ],
  },
  {
    code: "B2",
    slug: "b2",
    block: "B",
    title: "ETF éligibles PEA : frais, réplication, distribution et chevauchement",
    minutes: 8,
    summary:
      "Un ETF est un fonds coté. Ce cours porte sur les ETF indiciels, qui cherchent à suivre un indice ; il existe aussi des ETF actifs. Quatre repères : les frais courants (TER), la réplication, la distribution et le chevauchement.",
    keyPoints: [
      "TER : frais annuels prélevés dans la valeur du fonds. Un TER de 0,20 % représente environ 2 € par an sur une valeur moyenne de 1 000 €.",
      "Réplication physique : le fonds détient les titres de l'indice, en totalité ou par échantillon.",
      "Réplication synthétique : le fonds détient d'autres titres et reçoit la performance de l'indice via un contrat d'échange (swap) avec une banque. C'est ce mécanisme qui permet à certains ETF éligibles au PEA de suivre des indices non européens ; il ajoute un risque de contrepartie encadré par la réglementation.",
      "Capitalisation : les revenus sont réinvestis selon la politique du fonds. Distribution : ils peuvent être versés aux porteurs ; aucun versement n'est garanti.",
      "Chevauchement (overlap) : deux ETF peuvent être exposés aux mêmes entreprises. Le calcul pondéré des positions communes peut montrer une concentration, pas nécessairement une erreur. La date et la couverture des données comptent ; pour un ETF synthétique, les titres détenus et ceux de l'indice peuvent différer.",
      "Écart de suivi : pour un ETF indiciel, la performance peut différer de celle de son indice (frais, méthode, fiscalité des revenus).",
    ],
    limits: [
      "Le TER n'est pas le coût total : courtage, écart achat/vente et éventuels frais de change s'ajoutent.",
      "La composition d'un fonds évolue : un chevauchement mesuré à une date peut changer.",
      "L'éligibilité au PEA d'un fonds se vérifie dans sa documentation officielle (DIC, prospectus).",
    ],
    glossary: ["etf", "ter", "replication_physique", "replication_synthetique", "capitalisation_distribution", "overlap"],
    sources: [
      { label: "AMF — comprendre les ETF", url: "https://www.amf-france.org/fr/espace-epargnants/comprendre-les-produits-financiers/placements-collectifs/trackers-etf" },
      { label: "Service-public.gouv.fr — PEA", url: "https://www.service-public.gouv.fr/particuliers/vosdroits/F2385" },
    ],
    quiz: [
      {
        id: "B2-q1",
        prompt: "Un ETF affiche un TER de 0,20 %. Pour 1 000 € investis toute l'année, les frais courants représentent environ…",
        options: [
          { id: "a", label: "0,20 €" },
          { id: "b", label: "2 €" },
          { id: "c", label: "20 €" },
        ],
        correct: "b",
        explanation: "0,20 % de 1 000 € = 2 €. Ces frais sont prélevés dans la valeur du fonds, sans facture séparée.",
      },
      {
        id: "B2-q2",
        prompt: "Dans une réplication synthétique, la performance de l'indice est obtenue…",
        options: [
          { id: "a", label: "En achetant toutes les actions de l'indice" },
          { id: "b", label: "Grâce à un contrat d'échange (swap) avec une contrepartie bancaire" },
          { id: "c", label: "En suivant les recommandations d'un gérant" },
        ],
        correct: "b",
        explanation: "Le swap échange la performance du panier détenu contre celle de l'indice, avec un risque de contrepartie encadré.",
      },
      {
        id: "B2-q3",
        prompt: "Deux ETF présentent un fort chevauchement. Cela signifie…",
        options: [
          { id: "a", label: "Que leurs positions communes ont un poids important, ce qui peut limiter la diversification" },
          { id: "b", label: "Qu'ils ont les mêmes frais" },
          { id: "c", label: "Qu'ils appartiennent au même émetteur" },
        ],
        correct: "a",
        explanation: "Le chevauchement mesure le poids des positions communes, selon les données disponibles. Il ne dit rien des frais ni de l'émetteur et ne commande aucune vente.",
      },
    ],
  },

  // ------------------------------------------------------------------ BLOC C
  {
    code: "C1",
    slug: "c1",
    block: "C",
    title: "Fonctionnement de la BRVM",
    minutes: 7,
    summary:
      "La BRVM (Bourse régionale des valeurs mobilières), basée à Abidjan, est la bourse commune aux huit pays de l'UEMOA : Bénin, Burkina Faso, Côte d'Ivoire, Guinée-Bissau, Mali, Niger, Sénégal et Togo. Les titres cotent en franc CFA (XOF). Les ordres passent par une SGI agréée et le règlement-livraison s'effectue en T+2 depuis le 4 décembre 2025.",
    keyPoints: [
      "Devise : XOF, avec une parité fixe 1 EUR = 655,957 XOF. Ce repère est indicatif et non contractuel : frais de change et conditions bancaires s'ajoutent.",
      "SGI : société de gestion et d'intermédiation agréée par l'AMF-UMOA, le régulateur régional. Elle seule transmet les ordres et tient le compte-titres.",
      "DC/BR : le Dépositaire central / Banque de règlement conserve les titres et organise le règlement-livraison.",
      "T+2 : titres et fonds sont échangés deux jours ouvrés après la négociation. Le marché est passé de T+3 à T+2 le 4 décembre 2025.",
      "Liquidité : de nombreuses valeurs s'échangent en faibles volumes ; un ordre peut n'être exécuté qu'en partie, ou sur plusieurs séances.",
    ],
    limits: [
      "La parité est fixe mais repose sur un accord monétaire qui peut évoluer.",
      "Les conditions d'accès pour un investisseur résidant hors de l'UEMOA dépendent de la SGI choisie.",
      "La fiscalité varie selon le pays de l'émetteur et celui de l'investisseur.",
    ],
    glossary: ["xof", "sgi", "reglement_t2", "liquidite"],
    sources: [
      { label: "BRVM — site officiel", url: "https://www.brvm.org" },
      { label: "BCEAO", url: "https://www.bceao.int" },
    ],
    quiz: [
      {
        id: "C1-q1",
        prompt: "En quelle devise cotent les valeurs de la BRVM ?",
        options: [
          { id: "a", label: "En euros (EUR)" },
          { id: "b", label: "En franc CFA de l'UEMOA (XOF)" },
          { id: "c", label: "En dollars (USD)" },
        ],
        correct: "b",
        explanation: "La BRVM cote en XOF. Le repère 1 EUR = 655,957 XOF permet une conversion indicative.",
      },
      {
        id: "C1-q2",
        prompt: "Qui transmet les ordres d'un investisseur sur la BRVM ?",
        options: [
          { id: "a", label: "Une SGI agréée" },
          { id: "b", label: "La banque centrale directement" },
          { id: "c", label: "N'importe quelle application de paiement" },
        ],
        correct: "a",
        explanation: "Seules les SGI agréées par l'AMF-UMOA peuvent intervenir sur le marché pour le compte des investisseurs.",
      },
      {
        id: "C1-q3",
        prompt: "Depuis le 4 décembre 2025, le règlement-livraison sur la BRVM s'effectue…",
        options: [
          { id: "a", label: "Le jour même (T+0)" },
          { id: "b", label: "Trois jours ouvrés après la négociation (T+3)" },
          { id: "c", label: "Deux jours ouvrés après la négociation (T+2)" },
        ],
        correct: "c",
        explanation: "Le DC/BR a fait passer le cycle de T+3 à T+2 le 4 décembre 2025.",
      },
    ],
  },
  {
    code: "C2",
    slug: "c2",
    block: "C",
    title: "Dividendes bruts et nets, carnet d'ordres et ordre à cours limité",
    minutes: 8,
    summary:
      "Sur la BRVM, les dividendes occupent souvent une place importante. Il faut distinguer le rendement brut du rendement net estimé après retenue à la source (IRVM), et comprendre le carnet d'ordres pour éviter une exécution à un prix inattendu sur une valeur peu liquide.",
    keyPoints: [
      "Rendement brut = dividende brut ÷ cours. Exemple fictif : 650 XOF de dividende pour un cours de 10 000 XOF, soit 6,5 %.",
      "IRVM : retenue à la source dont le taux dépend du pays de l'émetteur et du type de titre. Exemple fictif avec une retenue hypothétique de 10 % : 650 XOF bruts deviennent 585 XOF nets, soit 5,85 %. Tout rendement net affiché est une estimation indicative non contractuelle.",
      "Un dividende n'est jamais acquis d'avance : il est voté par l'assemblée générale et peut être réduit ou supprimé.",
      "Carnet d'ordres : liste des offres d'achat et de vente en attente, avec prix et quantités. L'écart entre le meilleur prix acheteur et le meilleur prix vendeur forme la fourchette.",
      "Ordre à cours limité : il fixe un prix maximum à l'achat ou minimum à la vente ; il peut ne pas être exécuté, ou en partie. Ordre au marché : exécuté aux meilleurs prix disponibles, parfois loin du dernier cours sur un titre peu échangé.",
    ],
    limits: [
      "Les taux d'IRVM varient selon les pays et peuvent changer.",
      "Une imposition dans le pays de résidence de l'investisseur peut s'ajouter, selon les conventions fiscales.",
      "Les montants utilisés dans ce cours sont fictifs.",
    ],
    glossary: ["irvm", "carnet_ordres", "ordre_cours_limite", "ordre_marche", "liquidite", "xof", "dividende", "cours"],
    sources: [
      { label: "BRVM — site officiel", url: "https://www.brvm.org" },
      { label: "AMF-UMOA", url: "https://www.amf-umoa.org" },
    ],
    quiz: [
      {
        id: "C2-q1",
        prompt: "Dividende brut de 500 XOF, cours de 10 000 XOF : quel est le rendement brut ?",
        options: [
          { id: "a", label: "2 %" },
          { id: "b", label: "5 %" },
          { id: "c", label: "50 %" },
        ],
        correct: "b",
        explanation: "500 ÷ 10 000 = 0,05, soit 5 % avant toute retenue à la source.",
      },
      {
        id: "C2-q2",
        prompt: "Le rendement net affiché après IRVM est…",
        options: [
          { id: "a", label: "Une estimation indicative, non contractuelle, qui dépend du pays et de la situation" },
          { id: "b", label: "Un montant garanti par la bourse" },
          { id: "c", label: "Identique pour tous les investisseurs" },
        ],
        correct: "a",
        explanation: "Le taux de retenue varie et d'autres impôts peuvent s'ajouter : le net n'est qu'un repère indicatif.",
      },
      {
        id: "C2-q3",
        prompt: "Sur une valeur peu liquide, un ordre à cours limité permet…",
        options: [
          { id: "a", label: "D'être exécuté immédiatement quoi qu'il arrive" },
          { id: "b", label: "D'obtenir à coup sûr le dernier cours affiché" },
          { id: "c", label: "De fixer le prix maximum payé (achat) ou minimum accepté (vente), au risque de ne pas être exécuté" },
        ],
        correct: "c",
        explanation: "La limite protège contre un prix inattendu ; en contrepartie, l'exécution n'est pas assurée.",
      },
    ],
  },
];

/** Quiz express : 4 questions, une par bloc, pour se situer (n'écrit pas la progression des cours). */
export const EXPRESS_QUESTION_IDS = ["0.1-q2", "A1-q2", "B2-q2", "C2-q3"] as const;
