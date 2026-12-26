/** Module 3 — Épargne et placements (cours 9 à 12). Exemples fictifs. */
import { q, type IntensiveLesson } from "../types.ts";

const AMF = { label: "AMF — espace épargnants", url: "https://www.amf-france.org/fr/espace-epargnants" };
const IEFP = { label: "La finance pour tous (IEFP)", url: "https://www.lafinancepourtous.com" };
const BDF = { label: "Mes questions d'argent (Banque de France)", url: "https://www.mesquestionsdargent.fr" };
const SP = { label: "Service-Public", url: "https://www.service-public.gouv.fr" };

export const LESSONS_FR_3: IntensiveLesson[] = [
  {
    n: 9,
    module: 3,
    title: "Livrets, comptes à terme et épargne disponible",
    minutes: 15,
    objective: "Distinguer les livrets réglementés, les livrets bancaires et les comptes à terme, et comprendre leurs points communs.",
    sections: [
      {
        heading: "Les livrets réglementés",
        body: "Le Livret A, le LDDS (livret de développement durable et solidaire) et le LEP (livret d'épargne populaire) sont encadrés par l'État : taux fixé par les pouvoirs publics, plafond de dépôt, intérêts exonérés d'impôt et de prélèvements sociaux. Le LEP est réservé aux personnes dont le revenu fiscal ne dépasse pas un seuil et offre en général un taux plus élevé. Un même titulaire ne peut détenir qu'un seul livret de chaque type.",
      },
      {
        heading: "Livrets bancaires et comptes à terme",
        body: "Les livrets bancaires (ou « super livrets ») ont un taux fixé librement par chaque banque, parfois élevé pendant une période promotionnelle puis plus bas. Leurs intérêts sont imposables. Le compte à terme bloque une somme pendant une durée définie en échange d'un taux connu à l'avance ; un retrait anticipé est souvent pénalisé. Ces supports conservent le capital nominal et sont couverts par la garantie des dépôts.",
      },
      {
        heading: "Ce qu'ils apportent et ce qu'ils n'apportent pas",
        body: "Ces placements protègent le capital nominal et restent disponibles (sauf compte à terme). En contrepartie, leur rendement est modeste et peut être inférieur à l'inflation, ce qui fait baisser le pouvoir d'achat de l'épargne sur certaines périodes. Ils conviennent par nature aux besoins à court terme et à la réserve de précaution, moins à un objectif lointain où d'autres supports, plus risqués, peuvent être étudiés.",
      },
    ],
    example:
      "Exemple fictif : un livret bancaire affiche 4 % pendant trois mois puis 1,5 % le reste de l'année. Sur 10 000 €, les intérêts bruts de l'année sont d'environ 100 € (trois mois à 4 %) + 112 € (neuf mois à 1,5 %) = 212 €, soit un taux moyen d'environ 2,1 % avant impôt.",
    keyPoints: [
      "Livrets réglementés : taux fixé par l'État, plafond, intérêts exonérés.",
      "Le LEP est soumis à une condition de revenus.",
      "Les taux promotionnels des livrets bancaires sont temporaires et leurs intérêts imposables.",
      "Le compte à terme offre un taux connu contre un blocage de la somme.",
    ],
    limits: [
      "Taux et plafonds évoluent : ils sont à vérifier sur service-public.gouv.fr au moment de la lecture.",
      "Un rendement inférieur à l'inflation réduit le pouvoir d'achat de l'épargne.",
    ],
    sources: [SP, BDF, IEFP],
    quiz: [
      q("I9-1", "Le taux du Livret A est fixé :", ["Par les pouvoirs publics", "Librement par chaque banque", "Par la Banque centrale européenne"], "a", "Le taux des livrets réglementés est fixé par les pouvoirs publics."),
      q("I9-2", "Le LEP est :", ["Ouvert à tous, sans aucune condition", "Soumis à une condition de revenus", "Réservé aux personnes de moins de 26 ans"], "b", "Le LEP est soumis à une condition de revenus."),
      q("I9-3", "Les intérêts d'un livret bancaire non réglementé sont :", ["Exonérés, comme ceux du Livret A", "Soumis aux seuls prélèvements sociaux", "Imposables"], "c", "Contrairement aux livrets réglementés, leurs intérêts sont imposables."),
      q("I9-4", "Le compte à terme se caractérise par :", ["Un taux connu contre un blocage de la somme", "Une disponibilité totale et un taux promotionnel", "Une valeur qui varie chaque jour en bourse"], "a", "La somme est bloquée pour une durée définie ; un retrait anticipé est souvent pénalisé."),
      q("I9-5", "Dans l'exemple, pourquoi le taux moyen est-il d'environ 2,1 % et non 4 % ?", ["Parce que l'inflation est déduite du taux", "Parce que le taux de 4 % ne dure que trois mois", "Parce que les intérêts sont versés chaque trimestre"], "b", "Le taux de 4 % ne s'applique que trois mois ; le reste de l'année est rémunéré à 1,5 %."),
    ],
  },
  {
    n: 10,
    module: 3,
    title: "L'assurance vie : fonds en euros et unités de compte",
    minutes: 15,
    objective: "Comprendre le fonctionnement d'un contrat d'assurance vie, ses deux grandes familles de supports et ses frais.",
    sections: [
      {
        heading: "Un contrat, pas un placement unique",
        body: "L'assurance vie est un contrat dans lequel l'épargnant verse des sommes qui sont investies sur un ou plusieurs supports. L'argent reste disponible : un retrait (appelé rachat) est possible à tout moment, sous réserve des conditions applicables ; en France le délai de versement après demande de rachat peut atteindre deux mois. Le contrat permet aussi de désigner des bénéficiaires qui recevront le capital en cas de décès, avec un cadre fiscal particulier.",
      },
      {
        heading: "Fonds en euros et unités de compte",
        body: "Le fonds en euros protège en général le capital versé, net de frais : l'assureur s'engage sur sa valeur, et les intérêts acquis chaque année sont définitivement acquis dans la plupart des contrats. Son rendement est connu chaque année, a posteriori. Les unités de compte (fonds actions, obligations, immobilier, ETF) n'offrent aucune protection du capital : leur valeur monte et baisse avec les marchés. Beaucoup de contrats mélangent les deux.",
      },
      {
        heading: "Frais et fiscalité",
        body: "Les frais à examiner sont les frais sur versement, les frais de gestion annuels du contrat, les frais propres à chaque unité de compte et les éventuels frais d'arbitrage. Sur la durée, quelques dixièmes de point d'écart pèsent lourd. La fiscalité des gains devient plus favorable après huit ans de détention du contrat. Le FGAP peut intervenir en cas de défaillance d'un assureur éligible, généralement jusqu'à 70 000 € par assuré, souscripteur ou bénéficiaire et par assureur. Ce n'est pas une protection contre les pertes de marché.",
      },
    ],
    example:
      "Exemple fictif : 20 000 € sont versés, 70 % sur le fonds en euros et 30 % sur une unité de compte actions. Si les actions baissent de 20 % la même année et que le fonds en euros sert 2,5 % net, le contrat vaut environ 14 350 + 4 800 = 19 150 €.",
    keyPoints: [
      "L'assurance vie est un contrat ; l'argent reste disponible par rachat.",
      "Fonds en euros : vérifier l'étendue de la garantie du capital et les frais selon le contrat.",
      "Unités de compte : aucune protection du capital, valeur variable.",
      "La fiscalité des gains devient plus favorable après huit ans.",
    ],
    limits: [
      "Le rendement passé d'un fonds en euros ne dit rien de son rendement futur.",
      "Les règles fiscales évoluent ; elles sont à vérifier sur impots.gouv.fr ou auprès d'un professionnel.",
    ],
    sources: [AMF, { label: "FGAP — conditions de garantie", url: "https://www.fgap.fr/?page_id=69" }, { label: "Service-Public — assurance vie", url: "https://www.service-public.gouv.fr/particuliers/vosdroits/F15274" }, IEFP],
    quiz: [
      q("I10-1", "Retirer de l'argent d'une assurance vie s'appelle :", ["Un arbitrage", "Un rachat", "Un versement libre"], "b", "Le retrait est appelé rachat ; il est possible à tout moment."),
      q("I10-2", "Sur le fonds en euros :", ["Le contrat prévoit une garantie du capital dont l'étendue peut varier", "Le capital suit les variations de la bourse", "Le rendement est fixé pour toute la durée"], "a", "L'assureur s'engage sur la valeur du capital, net de frais."),
      q("I10-3", "Les unités de compte :", ["Sont protégées par l'assureur, comme le fonds en euros", "Ont un rendement connu à l'avance chaque année", "Peuvent perdre de la valeur"], "c", "Leur valeur suit les marchés, à la hausse comme à la baisse."),
      q("I10-4", "La fiscalité des gains d'une assurance vie devient plus favorable après :", ["4 ans", "8 ans", "12 ans"], "b", "Le seuil de huit ans de détention du contrat est le repère clé."),
      q("I10-5", "Dans l'exemple, pourquoi le contrat vaut-il moins que 20 000 € ?", ["La baisse des actions dépasse le gain du fonds en euros", "Le fonds en euros a perdu de la valeur cette année", "Les frais d'entrée prélevés à la souscription ont absorbé 850 €"], "a", "6 000 € d'actions baissent de 1 200 € ; 14 000 € en euros gagnent 350 € : 19 150 € au total."),
    ],
  },
  {
    n: 11,
    module: 3,
    title: "Rendement, risque et horizon de placement",
    minutes: 15,
    objective: "Comprendre le lien entre rendement espéré et risque, et le rôle de l'horizon dans le choix d'un support.",
    sections: [
      {
        heading: "Rendement et risque vont ensemble",
        body: "En finance, un rendement potentiellement plus élevé s'accompagne d'un risque plus élevé : variations de valeur, possibilité de perte, durée de blocage. Un placement qui promet à la fois un rendement élevé, aucun risque et une disponibilité immédiate doit éveiller la méfiance. Ce triangle rendement, risque, disponibilité aide à situer n'importe quel produit : on ne peut généralement pas obtenir le maximum sur les trois côtés à la fois.",
      },
      {
        heading: "Le rôle de l'horizon",
        body: "L'horizon est la durée pendant laquelle l'argent peut rester placé sans en avoir besoin. Sur un horizon court, une baisse temporaire peut forcer à vendre à perte. Sur un horizon long, les variations ont davantage de temps pour se compenser, sans que cela soit assuré. Historiquement, les actions ont connu des baisses de plusieurs années. Associer chaque projet à son horizon (moins de 2 ans, 2 à 8 ans, plus de 8 ans) clarifie la réflexion.",
      },
      {
        heading: "Mesurer le risque",
        body: "La volatilité mesure l'ampleur des variations d'un placement. La perte maximale historique (baisse entre un plus haut et le plus bas suivant) donne une idée concrète des épisodes difficiles. Dans les documents réglementaires européens, l'indicateur synthétique de risque classe les produits de 1 (risque le plus faible) à 7 (risque le plus élevé). Ces mesures décrivent le passé et ne prédisent pas l'avenir.",
      },
    ],
    example:
      "Exemple fictif : un placement passe de 10 000 € à 6 500 € pendant une crise, puis remonte. Sa perte maximale est de 35 %. Pour revenir à 10 000 €, il doit ensuite progresser d'environ 54 % (3 500 / 6 500).",
    keyPoints: [
      "Un rendement potentiel plus élevé va avec un risque plus élevé.",
      "Rendement, risque et disponibilité ne peuvent pas être maximisés ensemble.",
      "L'horizon de chaque projet oriente le type de support envisageable.",
      "Après une perte de 35 %, il faut environ +54 % pour revenir au point de départ.",
    ],
    limits: [
      "Un horizon long n'élimine pas le risque de perte.",
      "Les mesures de risque sont calculées sur le passé et ne garantissent rien pour l'avenir.",
    ],
    sources: [AMF, IEFP],
    quiz: [
      q("I11-1", "Un placement qui promet rendement élevé, aucun risque et disponibilité immédiate :", ["Doit éveiller la méfiance", "Correspond à un livret réglementé", "Est réservé aux investisseurs avertis"], "a", "On ne peut généralement pas réunir les trois ; cette promesse est un signal d'alerte."),
      q("I11-2", "L'horizon de placement est :", ["La durée maximale autorisée pour un placement", "La durée pendant laquelle l'argent peut rester placé", "La date à laquelle le placement sera au plus haut"], "b", "C'est la durée pendant laquelle on peut se passer de cette somme."),
      q("I11-3", "L'indicateur synthétique de risque européen va de :", ["0 à 10", "1 à 5", "1 à 7"], "c", "Il classe les produits de 1 (risque le plus faible) à 7 (risque le plus élevé)."),
      q("I11-4", "Après une baisse de 50 %, quelle hausse faut-il pour revenir au départ ?", ["+50 %", "+100 %", "+75 %"], "b", "De 100 à 50, il faut doubler (+100 %) pour revenir à 100."),
      q("I11-5", "Un horizon long :", ["Supprime le risque de perte au-delà de dix ans de détention", "Laisse plus de temps aux variations, sans certitude", "Rend l'argent placé disponible plus rapidement"], "b", "Il donne du temps, mais aucune compensation n'est assurée."),
    ],
  },
  {
    n: 12,
    module: 3,
    title: "Diversification et allocation",
    minutes: 15,
    objective: "Comprendre ce qu'est la diversification, ce qu'elle réduit et ce qu'elle ne réduit pas, et la notion d'allocation.",
    sections: [
      {
        heading: "Ne pas tout concentrer",
        body: "Diversifier, c'est répartir son épargne entre plusieurs placements dont les variations ne vont pas toujours dans le même sens. La défaillance d'une entreprise pèse peu si elle ne représente qu'une petite part de l'ensemble. La diversification réduit ainsi le risque propre à un émetteur, un secteur ou un pays. Elle ne supprime pas le risque de marché : lors d'une crise générale, la plupart des actifs risqués baissent ensemble.",
      },
      {
        heading: "Les axes de diversification",
        body: "On peut diversifier selon plusieurs axes : les classes d'actifs (monétaire, obligations, actions, immobilier), les zones géographiques, les secteurs d'activité, les devises, et le temps. Investir par versements réguliers, plutôt qu'en une fois, étale le prix d'entrée : cette méthode est appelée versements programmés. Elle ne garantit pas un meilleur résultat, mais réduit l'impact du choix d'un moment précis.",
      },
      {
        heading: "Allocation et rééquilibrage",
        body: "L'allocation est la répartition choisie entre les grandes classes d'actifs, par exemple une part sécurisée et une part exposée aux marchés. Avec le temps, les écarts de performance la déforment : la part qui a monté pèse plus lourd. Le rééquilibrage consiste à revenir périodiquement à la répartition de départ. L'allocation dépend de l'horizon, de la tolérance aux pertes et des projets de chacun.",
      },
    ],
    example:
      "Exemple fictif : une allocation de départ de 60 % en fonds sécurisé et 40 % en fonds actions, sur 10 000 €. Après une année où les actions montent de 25 % et le fonds sécurisé de 2 %, la répartition devient environ 55 % / 45 % (6 120 € et 5 000 €).",
    keyPoints: [
      "La diversification réduit le risque propre à un émetteur, un secteur ou un pays.",
      "Elle ne supprime pas le risque de marché.",
      "Les versements programmés étalent le prix d'entrée dans le temps.",
      "Le rééquilibrage ramène l'allocation à la répartition choisie.",
    ],
    limits: [
      "Détenir beaucoup de produits n'est pas forcément être diversifié s'ils contiennent les mêmes titres.",
      "Aucune allocation n'est valable pour tous ; ce cours n'en recommande aucune.",
    ],
    sources: [AMF, IEFP],
    quiz: [
      q("I12-1", "La diversification réduit principalement :", ["Le risque propre à un émetteur ou un secteur", "Le risque de marché dans son ensemble, en cas de crise", "Les frais prélevés chaque année sur les placements"], "a", "Elle limite l'impact d'une défaillance isolée, pas le risque de marché global."),
      q("I12-2", "Lors d'une crise générale :", ["Actions et obligations baissent toujours ensemble", "La plupart des actifs risqués peuvent baisser ensemble", "Un portefeuille diversifié ne peut pas baisser"], "b", "Le risque de marché touche une large part des actifs en même temps."),
      q("I12-3", "Les versements programmés permettent :", ["D'obtenir le prix le plus bas de l'année", "D'éviter les baisses de marché", "D'étaler le prix d'entrée dans le temps"], "c", "Ils réduisent l'impact du choix d'un moment précis, sans garantir le résultat."),
      q("I12-4", "Le rééquilibrage consiste à :", ["Revenir à la répartition choisie", "Augmenter la part qui a le plus monté", "Changer d'allocation chaque année"], "a", "Il corrige la déformation de l'allocation due aux écarts de performance."),
      q("I12-5", "Détenir cinq fonds qui contiennent les mêmes actions, c'est :", ["Une diversification maximale", "Une diversification limitée", "Une diversification géographique"], "b", "S'ils contiennent les mêmes titres, le risque reste concentré."),
    ],
  },
];
