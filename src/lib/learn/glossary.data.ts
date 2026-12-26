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
      "Ratio des frais courants annuels d'un fonds ou d'un ETF, exprimé en pourcentage. Il est intégré dans la valeur du fonds et ne couvre pas tous les coûts (courtage, spread, change, frais de transaction éventuels). Un TER de 0,20 % correspond à environ 2 € par an sur une valeur moyenne de 1 000 €.",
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
      "Un fonds de capitalisation réinvestit les revenus selon sa politique ; un fonds de distribution peut les reverser aux porteurs. Une distribution n'est pas garantie.",
  },
  {
    id: "overlap",
    term: "Chevauchement (overlap)",
    definition:
      "Part pondérée des positions communes à deux fonds : pour chaque titre commun, on additionne le plus petit des deux poids. Un fort chevauchement peut limiter la diversification supplémentaire ; ce n'est pas forcément un doublon à supprimer. Une liste partielle ne donne qu'un minimum observé. Pour un ETF synthétique, les titres détenus et ceux de l'indice auquel il est exposé peuvent être différents.",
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
      "Ordre qui privilégie l'exécution aux prix disponibles sans limite de prix. Il peut être exécuté à plusieurs prix, partiellement ou pas du tout ; le dernier cours affiché ne garantit aucun prix.",
  },
  {
    id: "horizon",
    term: "Horizon",
    definition:
      "Durée pendant laquelle une somme peut rester placée sans en avoir besoin. Un horizon long donne davantage de temps pour absorber des variations, mais une baisse peut être définitive.",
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
      "Réserve facilement disponible, séparée des placements risqués et destinée aux imprévus. La protection du capital, les délais de retrait et l'érosion du pouvoir d'achat par l'inflation restent à distinguer.",
  },
  {
    id: "etf",
    term: "ETF (fonds coté en bourse)",
    definition: "Fonds dont les parts s'échangent en bourse. Les ETF indiciels cherchent à reproduire un indice ; les ETF actifs suivent une stratégie gérée. Le capital n'est pas garanti.",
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
      "Enveloppe fiscale française réservée aux titres et fonds remplissant les conditions d'éligibilité. Le délai de 5 ans court à partir de l'ouverture du plan, correspondant au premier versement, et non à partir de chaque achat. Les conditions de retrait et de fiscalité sont à vérifier auprès de Service-Public ou de son établissement.",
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
    definition: "Rapport entre le cours d'une action et le bénéfice par action. Un bénéfice nul ou négatif rend ce ratio peu interprétable. Il se compare dans un même secteur et dans le temps ; seul, il ne détermine pas une juste valeur.",
  },
  { id: "action", term: "Action", definition: "Titre représentant une part du capital d'une société. Sa valeur varie et un dividende éventuel n'est pas garanti." },
  { id: "obligation", term: "Obligation", definition: "Titre de dette : l'émetteur s'engage selon le contrat à rembourser le capital et éventuellement à verser des intérêts. Un défaut, une revente à perte ou une hausse des taux peuvent entraîner une perte." },
  { id: "cto", term: "CTO (compte-titres ordinaire)", definition: "Compte destiné à détenir des titres financiers. Les produits disponibles, frais et règles fiscales dépendent du courtier, du produit et de la situation." },
  { id: "trading", term: "Trading", definition: "Achats et ventes de titres souvent plus fréquents qu'un investissement de long terme, pour tenter de profiter des variations de prix. Les risques de perte et les frais peuvent être importants." },
  { id: "cours", term: "Cours et cotation", definition: "Prix observé d'un titre sur un marché à un instant donné. La cotation peut être en temps réel, différée ou de clôture ; elle n'est pas forcément le prix obtenu lors d'une opération." },
  { id: "dividende", term: "Dividende", definition: "Somme éventuellement distribuée par une entreprise ou un fonds aux détenteurs de titres. Le versement, le montant et les conséquences fiscales ne sont pas garantis." },
  { id: "performance", term: "Performance", definition: "Variation de valeur sur une période, en tenant compte des revenus et des frais selon la méthode utilisée. La performance n'est pas la même chose que la somme des versements ou la valeur actuelle du portefeuille." },
  { id: "budget", term: "Budget", definition: "Tableau des revenus et dépenses pour une période. Il montre les flux d'argent, pas la valeur de tous les biens." },
  { id: "patrimoine", term: "Patrimoine net", definition: "Valeur estimée des biens et avoirs moins les dettes, à une date donnée et dans une même devise." },
  { id: "inflation", term: "Inflation", definition: "Hausse générale des prix sur une période. Une somme d'argent inchangée peut alors perdre du pouvoir d'achat." },
  { id: "taeg", term: "TAEG (taux annuel effectif global)", definition: "Indicateur annuel du coût d'un crédit incluant intérêts et certains frais obligatoires. Il ne correspond pas nécessairement au seul taux nominal." },
  { id: "diversification", term: "Diversification", definition: "Répartition entre plusieurs expositions pour limiter certains risques de concentration. Elle n'élimine pas le risque de baisse générale." },
  { id: "allocation", term: "Allocation", definition: "Répartition des sommes entre plusieurs catégories de placements ou types d'actifs. Elle ne constitue pas en elle-même une recommandation." },
  { id: "assurance_vie", term: "Assurance vie", definition: "Contrat français pouvant comporter différents supports. La disponibilité, la garantie éventuelle du capital, les frais et la fiscalité dépendent du contrat et de ses conditions." },
  { id: "per_retraite", term: "PER (plan d'épargne retraite)", definition: "Enveloppe d'épargne destinée à la retraite, en principe bloquée jusqu'à celle-ci, sauf cas prévus par la loi. À distinguer du ratio boursier PER." },
  { id: "scpi", term: "SCPI (société civile de placement immobilier)", definition: "Placement collectif immobilier dont les parts donnent une exposition à un parc de biens. Le revenu et la revente ne sont pas garantis." },
  { id: "psfp", term: "PSFP (prestataire de services de financement participatif)", definition: "Statut européen applicable aux services d'investissement participatif entrant dans son champ. L'habilitation en France peut provenir d'un agrément français ou d'un passeport européen." },
] as const satisfies readonly GlossaryEntry[];

export type GlossaryId = (typeof GLOSSARY)[number]["id"];
