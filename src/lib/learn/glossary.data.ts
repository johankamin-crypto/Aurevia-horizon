/**
 * Glossaire pédagogique (contenu statique, versionné avec le code).
 * Aucune donnée personnelle : servable à tous depuis la mémoire du serveur.
 */
export interface GlossaryEntry {
  id: string;
  term: string;
  definition: string;
}

export const GLOSSARY = [
  {
    id: "ter",
    term: "TER (frais courants)",
    definition:
      "Total des frais annuels d'un fonds ou d'un ETF, exprimé en pourcentage. Ils sont prélevés directement dans la valeur du fonds, pas facturés à part. Un TER de 0,20 % correspond à environ 2 € par an pour 1 000 € investis.",
  },
  {
    id: "replication_physique",
    term: "Réplication physique",
    definition:
      "Méthode par laquelle un ETF détient réellement les titres de l'indice suivi, en totalité ou par échantillon représentatif.",
  },
  {
    id: "replication_synthetique",
    term: "Réplication synthétique",
    definition:
      "Méthode par laquelle un ETF détient un panier d'autres titres et reçoit la performance de l'indice grâce à un contrat d'échange (swap) avec une banque. Elle ajoute un risque de contrepartie, encadré par la réglementation.",
  },
  {
    id: "capitalisation_distribution",
    term: "Capitalisation / distribution",
    definition:
      "Un fonds de capitalisation réinvestit les dividendes reçus ; un fonds de distribution les reverse périodiquement aux porteurs.",
  },
  {
    id: "overlap",
    term: "Chevauchement (overlap)",
    definition:
      "Part des entreprises détenues en commun par deux fonds. Un fort chevauchement signifie que détenir les deux apporte peu de diversification supplémentaire. Ce repère doit être daté, car la composition des fonds évolue.",
  },
  {
    id: "liquidite",
    term: "Liquidité",
    definition:
      "Facilité avec laquelle un titre peut être acheté ou vendu rapidement sans faire varier son prix. Un titre peu liquide s'échange en faibles volumes : l'exécution peut être partielle ou se faire loin du dernier cours.",
  },
  {
    id: "carnet_ordres",
    term: "Carnet d'ordres",
    definition:
      "Liste des ordres d'achat et de vente en attente sur un titre, avec leurs prix et quantités. L'écart entre le meilleur prix acheteur et le meilleur prix vendeur s'appelle la fourchette.",
  },
  {
    id: "ordre_cours_limite",
    term: "Ordre à cours limité",
    definition:
      "Ordre qui fixe le prix maximum accepté à l'achat ou le prix minimum accepté à la vente. Il protège contre une exécution à un prix inattendu, mais peut ne pas être exécuté, ou seulement en partie.",
  },
  {
    id: "ordre_marche",
    term: "Ordre au marché",
    definition:
      "Ordre exécuté au meilleur prix disponible au moment de son arrivée. Sur un titre peu liquide, ce prix peut être éloigné du dernier cours affiché.",
  },
  {
    id: "horizon",
    term: "Horizon",
    definition:
      "Durée pendant laquelle une somme peut rester placée sans en avoir besoin. Court, moyen ou long terme : plus l'horizon est court, moins une baisse temporaire a le temps d'être compensée.",
  },
  {
    id: "perte_capital",
    term: "Perte en capital",
    definition: "Situation où la valeur d'un placement devient inférieure à la somme investie. Elle peut être temporaire ou définitive.",
  },
  {
    id: "volatilite",
    term: "Volatilité",
    definition: "Ampleur des variations de prix d'un actif sur une période. Une forte volatilité signifie des écarts importants, à la hausse comme à la baisse.",
  },
  {
    id: "interets_composes",
    term: "Intérêts composés",
    definition:
      "Mécanisme par lequel les gains réinvestis produisent à leur tour des gains. Exemple théorique : 1 000 € à un taux fictif de 5 % par an valent 1 050 € après un an, puis 1 102,50 € après deux ans.",
  },
  {
    id: "epargne_precaution",
    term: "Épargne de précaution",
    definition:
      "Réserve disponible immédiatement, placée sur un support dont la valeur ne varie pas, pour faire face aux imprévus sans devoir vendre des placements au mauvais moment.",
  },
  {
    id: "etf",
    term: "ETF (fonds indiciel coté)",
    definition: "Fonds coté en bourse qui cherche à reproduire l'évolution d'un indice (par exemple un indice d'actions mondiales ou européennes).",
  },
  {
    id: "indice",
    term: "Indice boursier",
    definition: "Panier d'actions dont l'évolution résume celle d'un marché ou d'un secteur (CAC 40, S&P 500…). Un indice ne s'achète pas directement : on peut l'approcher via un fonds.",
  },
  {
    id: "pea",
    term: "PEA (plan d'épargne en actions)",
    definition:
      "Enveloppe fiscale française réservée aux actions européennes éligibles et aux fonds qui en détiennent au moins 75 %. Avantage fiscal sous conditions de durée (5 ans). Règles à vérifier sur service-public.gouv.fr ou auprès de son établissement.",
  },
  {
    id: "sgi",
    term: "SGI (Société de gestion et d'intermédiation)",
    definition:
      "Intermédiaire agréé par l'AMF-UMOA, seul habilité à transmettre les ordres de bourse sur la BRVM et à tenir les comptes-titres des investisseurs.",
  },
  {
    id: "reglement_t2",
    term: "Règlement-livraison (T+1, T+2)",
    definition:
      "Délai entre la négociation (T) et l'échange effectif des titres contre les fonds. BRVM : T+2 depuis le 4 décembre 2025. Union européenne : T+2, passage à T+1 prévu le 11 octobre 2027. États-Unis : T+1 depuis mai 2024.",
  },
  {
    id: "irvm",
    term: "Retenue à la source / IRVM",
    definition:
      "Impôt prélevé sur les dividendes avant leur versement. Sur la BRVM, l'IRVM (impôt sur le revenu des valeurs mobilières) dépend du pays de l'émetteur et du type de titre. Tout rendement « net » affiché est une estimation indicative non contractuelle.",
  },
  {
    id: "xof",
    term: "XOF (franc CFA de l'UEMOA)",
    definition:
      "Devise des huit pays de l'UEMOA et de la BRVM. Parité fixe avec l'euro : 1 EUR = 655,957 XOF, repère indicatif non contractuel (frais de change et conditions bancaires non inclus).",
  },
  {
    id: "per",
    term: "PER (price earnings ratio)",
    definition: "Rapport entre le cours d'une action et le bénéfice par action. Il se compare dans un même secteur et dans le temps ; seul, il ne dit pas si un titre est « cher ».",
  },
] as const satisfies readonly GlossaryEntry[];

export type GlossaryId = (typeof GLOSSARY)[number]["id"];
