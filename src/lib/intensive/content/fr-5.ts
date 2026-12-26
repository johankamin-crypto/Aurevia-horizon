/** Module 5 — Enveloppes, fiscalité, devises et immobilier (cours 17 à 20). Exemples fictifs. */
import { q, type IntensiveLesson } from "../types.ts";

const AMF = { label: "AMF — espace épargnants", url: "https://www.amf-france.org/fr/espace-epargnants" };
const IEFP = { label: "La finance pour tous (IEFP)", url: "https://www.lafinancepourtous.com" };
const SP = { label: "Service-Public", url: "https://www.service-public.gouv.fr" };
const IMPOTS = { label: "impots.gouv.fr", url: "https://www.impots.gouv.fr" };
const BCEAO = { label: "BCEAO", url: "https://www.bceao.int" };

export const LESSONS_FR_5: IntensiveLesson[] = [
  {
    n: 17,
    module: 5,
    title: "Les enveloppes : compte-titres, PEA, assurance vie, PER",
    minutes: 15,
    objective: "Distinguer le placement (ce que l'on détient) de l'enveloppe (le cadre qui le contient) et connaître les grandes enveloppes françaises.",
    sections: [
      {
        heading: "Placement et enveloppe",
        body: "Un même fonds ou un même ETF peut être détenu dans différentes enveloppes. L'enveloppe est le cadre juridique et fiscal : elle détermine ce qu'on peut y loger, les plafonds, la disponibilité de l'argent et la fiscalité des gains. Confondre les deux est fréquent. Le choix d'une enveloppe dépend de l'horizon, de l'usage prévu de l'argent et de la situation fiscale de chacun.",
      },
      {
        heading: "Compte-titres et PEA",
        body: "Le compte-titres ordinaire (CTO) n'a pas de plafond légal de versements et peut accueillir des titres de nombreux marchés, sous réserve des produits accessibles chez l'intermédiaire et des règles applicables ; les gains réalisés et revenus perçus y sont en principe imposables. Le PEA classique accueille les titres et fonds remplissant les conditions d'éligibilité, avec un plafond de versements de 150 000 €. Le délai de cinq ans commence au premier versement ; les gains retirés après ce délai sont en principe exonérés d'impôt sur le revenu, les prélèvements sociaux restant dus. Un retrait avant cinq ans entraîne en principe la clôture du plan, sauf exceptions.",
      },
      {
        heading: "Assurance vie et PER",
        body: "L'assurance vie (cours 10) offre une grande souplesse et une fiscalité plus favorable après huit ans. Le plan d'épargne retraite (PER) vise la préparation de la retraite : les versements volontaires peuvent être déduits du revenu imposable dans certaines limites, mais l'épargne est en principe bloquée jusqu'à la retraite, sauf cas de déblocage anticipé prévus par la loi, comme l'achat de la résidence principale ou certains accidents de la vie.",
      },
    ],
    example:
      "Exemple fictif : le même ETF actions européennes est détenu par Lucas sur un CTO et par Inès sur un PEA ouvert depuis six ans. À gain égal, Lucas est imposé sur sa plus-value dès la vente ; Inès, après cinq ans, ne paie que les prélèvements sociaux sur le gain retiré.",
    keyPoints: [
      "Le placement est ce que l'on détient ; l'enveloppe est le cadre fiscal qui le contient.",
      "CTO : pas de plafond légal de versements, accès selon les produits et règles ; gains réalisés généralement imposables.",
      "PEA : titres européens éligibles, plafond 150 000 €, avantage fiscal après cinq ans.",
      "PER : versements déductibles dans certaines limites, épargne bloquée sauf cas prévus.",
    ],
    limits: [
      "Les plafonds et règles fiscales évoluent : ils sont à vérifier sur service-public.gouv.fr et impots.gouv.fr.",
      "L'intérêt d'une enveloppe dépend de la situation fiscale de chacun ; ce cours n'en recommande aucune.",
    ],
    sources: [{ label: "Service-Public — PEA", url: "https://www.service-public.gouv.fr/particuliers/vosdroits/F2385" }, IMPOTS, { label: "AMF — date d'ouverture du PEA", url: "https://www.amf-france.org/fr/le-mediateur/journal-de-bord-du-mediateur/dossiers-du-mois/pea-et-pea-pme-limportance-du-premier-versement-pour-valider-la-date-douverture" }],
    quiz: [
      q("I17-1", "Une enveloppe fiscale détermine notamment :", ["Le cours de bourse des titres détenus", "La fiscalité et la disponibilité de l'argent", "Le niveau de risque des placements"], "b", "L'enveloppe fixe le cadre juridique et fiscal, pas la performance du placement."),
      q("I17-2", "Le plafond de versements d'un PEA classique est de :", ["150 000 €", "22 950 €", "100 000 €"], "a", "Le PEA classique est plafonné à 150 000 € de versements."),
      q("I17-3", "Le compte-titres ordinaire :", ["Est limité aux titres européens", "Est exonéré d'impôt après 5 ans", "N'a pas de plafond légal de versements"], "c", "Le CTO peut contenir des titres de nombreux marchés, selon l'offre de l'intermédiaire et la réglementation, sans plafond légal de versements."),
      q("I17-4", "Après cinq ans, les gains retirés d'un PEA :", ["Sont exonérés de tout prélèvement", "Ne supportent que les prélèvements sociaux", "Sont soumis au prélèvement forfaitaire"], "b", "L'exonération porte sur l'impôt sur le revenu ; les prélèvements sociaux restent dus."),
      q("I17-5", "L'épargne d'un PER est en principe :", ["Disponible à tout moment, sans condition", "Bloquée jusqu'à la retraite, sauf cas prévus", "Disponible après cinq ans de détention"], "b", "Des déblocages anticipés existent, par exemple pour l'achat de la résidence principale."),
    ],
  },
  {
    n: 18,
    module: 5,
    title: "Les principes de la fiscalité de l'épargne",
    minutes: 15,
    objective: "Comprendre les grands principes de l'imposition des revenus de l'épargne en France, sans entrer dans les taux qui évoluent.",
    sections: [
      {
        heading: "Ce qui est imposé",
        body: "Les revenus de l'épargne prennent trois formes : intérêts (livrets bancaires, obligations, comptes à terme), dividendes (actions) et plus-values (gain réalisé lors d'une vente). Une plus-value n'est imposée qu'au moment où elle est réalisée, c'est-à-dire lors de la vente ; tant que le titre est conservé, la plus-value est dite latente. Les moins-values réalisées peuvent, sous conditions, s'imputer sur des plus-values de même nature.",
      },
      {
        heading: "Impôt et prélèvements sociaux",
        body: "En France, ces revenus supportent en principe deux prélèvements : l'impôt sur le revenu et les prélèvements sociaux. Par défaut, ils sont soumis à un prélèvement forfaitaire unique (PFU, ou « flat tax ») qui regroupe les deux. Le contribuable peut, sur option globale, choisir l'imposition au barème progressif de l'impôt sur le revenu, intéressante dans certaines situations. Les taux en vigueur sont publiés sur impots.gouv.fr.",
      },
      {
        heading: "Les régimes particuliers",
        body: "Certains supports ont leur propre régime : livrets réglementés exonérés, PEA après cinq ans, assurance vie avec un abattement annuel après huit ans, PER avec déduction à l'entrée et imposition à la sortie. Les revenus perçus à l'étranger (dividendes d'actions américaines par exemple) peuvent subir une retenue à la source dans le pays d'origine, partiellement compensée selon les conventions fiscales. La déclaration annuelle reprend les montants du formulaire fiscal (IFU) envoyé par l'établissement.",
      },
    ],
    example:
      "Exemple fictif : Sami vend en mai des parts de fonds avec une plus-value de 800 € et, en octobre, une action avec une moins-value de 300 €. Sous réserve des règles d'imputation, sa plus-value nette imposable de l'année est de 500 €.",
    keyPoints: [
      "Intérêts, dividendes et plus-values sont les trois revenus de l'épargne.",
      "Une plus-value n'est imposée qu'une fois réalisée, lors de la vente.",
      "Par défaut s'applique le prélèvement forfaitaire unique ; l'option pour le barème est possible.",
      "Certaines enveloppes ont leur propre régime fiscal.",
    ],
    limits: [
      "Les taux et règles changent avec les lois de finances : seul impots.gouv.fr fait foi.",
      "Ce cours ne remplace pas l'avis d'un professionnel pour une situation particulière.",
    ],
    sources: [IMPOTS, SP, IEFP],
    quiz: [
      q("I18-1", "Une plus-value latente :", ["Est imposée chaque 31 décembre", "N'est imposée qu'à la vente", "Est imposée au moment de l'achat"], "b", "L'imposition intervient lors de la réalisation, c'est-à-dire de la vente."),
      q("I18-2", "Par défaut, les revenus de l'épargne imposables sont soumis :", ["Au prélèvement forfaitaire unique", "Au barème progressif, sans option", "Aux seuls prélèvements sociaux"], "a", "Le PFU s'applique par défaut, avec une option possible pour le barème."),
      q("I18-3", "Les dividendes d'une action étrangère peuvent :", ["Être exonérés en France", "Être imposés uniquement à l'étranger", "Subir une retenue à la source"], "c", "Une retenue à la source peut s'appliquer, partiellement compensée selon les conventions fiscales."),
      q("I18-4", "Le formulaire IFU envoyé par l'établissement sert à :", ["Ouvrir un compte-titres auprès d'une banque", "Déclarer les revenus de l'épargne", "Calculer le plafond restant du PEA"], "b", "Il récapitule les revenus à reporter sur la déclaration."),
      q("I18-5", "Dans l'exemple, la plus-value nette de Sami est de :", ["1 100 €", "800 €", "500 €"], "c", "800 € de plus-value moins 300 € de moins-value imputable : 500 €."),
    ],
  },
  {
    n: 19,
    module: 5,
    title: "Les devises et le risque de change (EUR, USD, XOF)",
    minutes: 15,
    objective: "Comprendre comment une devise influence la valeur d'un placement et le cas particulier du franc CFA (XOF).",
    sections: [
      {
        heading: "Le risque de change",
        body: "Un placement libellé dans une autre devise que celle de l'épargnant combine deux variations : celle du placement lui-même et celle du taux de change. Une action américaine qui monte de 10 % en dollars peut rapporter moins, voire perdre, en euros si le dollar baisse face à l'euro pendant la même période. L'effet joue aussi dans l'autre sens. Certains fonds sont « couverts » contre ce risque, moyennant un coût.",
      },
      {
        heading: "Le cas du franc CFA (XOF)",
        body: "Le franc CFA de l'Afrique de l'Ouest (XOF), utilisé par les huit pays de l'UEMOA et géré par la BCEAO, a une parité fixe avec l'euro : 1 EUR = 655,957 XOF. Tant que cette parité est maintenue, il n'y a pas de risque de change entre l'euro et le XOF au quotidien. En revanche, un placement en XOF reste exposé aux risques propres au marché concerné, comme ceux de la BRVM, la bourse régionale.",
      },
      {
        heading: "Ne jamais additionner des devises différentes",
        body: "Additionner 1 000 € et 1 000 $ n'a pas de sens sans conversion à un taux et une date précis. Pour suivre un patrimoine réparti entre plusieurs devises, il est plus clair de présenter les totaux séparément par devise, puis éventuellement une conversion indicative, datée. C'est la règle appliquée dans le journal d'Aurevia Horizon. Les frais de change appliqués par les intermédiaires sont aussi à prendre en compte.",
      },
    ],
    example:
      "Exemple fictif : 1 000 € sont convertis en dollars à 1 EUR = 1,10 USD (1 100 $) et investis. Un an plus tard, le placement vaut 1 210 $ (+10 %). Si le taux est passé à 1 EUR = 1,21 USD, la valeur en euros est de 1 000 € : aucun gain en euros.",
    keyPoints: [
      "Un placement en devise étrangère combine la variation du placement et celle du change.",
      "Un fonds « couvert » limite le risque de change, moyennant un coût.",
      "Le XOF a une parité fixe avec l'euro : 1 EUR = 655,957 XOF.",
      "Les totaux en devises différentes se présentent séparément, jamais additionnés tels quels.",
    ],
    limits: [
      "Une parité fixe dépend d'accords monétaires qui peuvent évoluer.",
      "Les taux de change futurs ne sont pas prévisibles.",
    ],
    sources: [BCEAO, AMF, IEFP],
    quiz: [
      q("I19-1", "Une action américaine monte de 10 % en dollars. En euros, le résultat :", ["Est toujours de +10 %, comme en dollars", "Dépend aussi de l'évolution du dollar", "Est toujours supérieur à +10 % en euros"], "b", "La variation du change s'ajoute ou se retranche à celle du placement."),
      q("I19-2", "La parité entre l'euro et le franc CFA (XOF) est :", ["1 EUR = 655,957 XOF", "Variable selon le marché", "1 EUR = 100 XOF"], "a", "Le XOF a une parité fixe avec l'euro."),
      q("I19-3", "Un fonds « couvert » contre le risque de change :", ["Supprime tout risque de perte", "N'a aucun coût pour l'épargnant", "Limite l'effet du change, avec un coût"], "c", "La couverture a un coût et ne protège pas contre la baisse du placement lui-même."),
      q("I19-4", "Additionner 1 000 € et 1 000 $ sans conversion :", ["Donne 2 000 €", "N'a pas de sens", "Donne 2 000 $"], "b", "Il faut convertir à un taux et une date précis, ou présenter les totaux séparément."),
      q("I19-5", "Dans l'exemple, pourquoi le gain en euros est-il nul ?", ["La hausse est compensée par la baisse du dollar", "Le placement a baissé en dollars sur l'année", "Les frais de change ont absorbé tout le gain"], "a", "+10 % en dollars, mais le dollar a perdu environ 9 % face à l'euro : 1 210 / 1,21 = 1 000 €."),
    ],
  },
  {
    n: 20,
    module: 5,
    title: "L'immobilier : détenir, louer ou passer par un placement",
    minutes: 15,
    objective: "Comparer les grandes façons d'être exposé à l'immobilier et leurs caractéristiques en termes de coût, de liquidité et de risque.",
    sections: [
      {
        heading: "Résidence principale et investissement locatif",
        body: "La résidence principale est d'abord un lieu de vie ; en France, la plus-value réalisée à sa revente est exonérée d'impôt. L'investissement locatif vise des loyers et une éventuelle plus-value. Il implique des frais d'acquisition (notaire, éventuels frais d'agence), de l'entretien, de la taxe foncière, des risques de vacance et d'impayés, et une fiscalité des loyers. Le rendement brut (loyers annuels / prix) diffère nettement du rendement net de charges et d'impôts.",
      },
      {
        heading: "La pierre-papier : SCPI et fonds immobiliers",
        body: "Les SCPI (sociétés civiles de placement immobilier) achètent et gèrent un parc d'immeubles, le plus souvent de bureaux, de commerces ou de santé, et distribuent une partie des loyers aux porteurs de parts. Elles permettent d'investir de petits montants avec une gestion déléguée. Leurs frais de souscription sont souvent élevés, la revente des parts peut prendre du temps, et la valeur des parts peut baisser, comme l'ont montré certaines baisses récentes.",
      },
      {
        heading: "Financement participatif et immobilier fractionné",
        body: "Le financement participatif immobilier peut prendre la forme de prêts ou de souscriptions de titres. Le fractionnement immobilier peut correspondre à des titres ou à des droits aux revenus, selon le montage ; il ne signifie pas toujours être propriétaire du bien. Pour le crowdfunding d'investissement relevant du régime européen, la plateforme doit disposer du statut PSFP et être habilitée à opérer en France (agrément français ou passeport européen). Pour d'autres offres fractionnées, le statut requis dépend du montage. Une perte totale ou partielle et une absence de liquidité sont possibles. La rubrique Immobilier d'Aurevia Horizon détaille ces mécanismes.",
      },
    ],
    example:
      "Exemple fictif : un studio acheté 150 000 € (frais compris) est loué 650 € par mois, soit 7 800 € par an : rendement brut de 5,2 %. Après taxe foncière, charges non récupérables, assurance et un mois de vacance (environ 2 300 € au total), le rendement avant impôt tombe à environ 3,7 %.",
    keyPoints: [
      "Le rendement brut d'un logement locatif diffère fortement du rendement net.",
      "Les SCPI mutualisent un parc immobilier, avec des frais d'entrée souvent élevés.",
      "La valeur des parts de SCPI peut baisser et leur revente peut prendre du temps.",
      "Le crowdfunding d'investissement exige un PSFP habilité ; les offres fractionnées peuvent relever d'autres statuts. Risque de perte.",
    ],
    limits: [
      "L'immobilier est peu liquide : vendre un bien ou des parts peut prendre des mois.",
      "Ce cours ne compare pas achat et location pour une situation donnée.",
    ],
    sources: [{ label: "AMF — vérifier un intermédiaire", url: "https://www.amf-france.org/fr/quelles-sont-les-verifications-faire-concernant-votre-intermediaire-financier" }, { label: "AMF — financement participatif immobilier", url: "https://www.amf-france.org/fr/espace-epargnants/comprendre-les-produits-financiers/financement-participatif-crowdfunding/investir-le-crowdfunding-immobilier" }, SP, IEFP],
    quiz: [
      q("I20-1", "Le rendement brut d'un logement locatif se calcule :", ["Loyers annuels / prix d'achat", "Loyers nets de charges / prix", "Prix de revente / prix d'achat"], "a", "C'est le rapport entre loyers annuels et prix, avant charges et impôts."),
      q("I20-2", "Une SCPI :", ["Garantit la valeur de ses parts à tout moment", "Gère un parc d'immeubles et reverse des loyers", "Prête de l'argent à des promoteurs immobiliers"], "b", "Elle mutualise un parc immobilier ; la valeur des parts peut baisser."),
      q("I20-3", "La revente de parts de SCPI :", ["Est immédiate, comme une action", "Est garantie par la société de gestion", "Peut prendre du temps"], "c", "Il faut trouver un acquéreur ou que la SCPI dispose de liquidités."),
      q("I20-4", "Pour du crowdfunding immobilier relevant du régime européen, la plateforme doit être :", ["PSFP habilité en France", "Simplement immatriculée à l'ORIAS", "Un établissement bancaire"], "a", "Le statut PSFP peut relever d'un agrément français ou d'un passeport européen. Les listes AMF et ESMA permettent de vérifier l'habilitation."),
      q("I20-5", "Dans l'exemple, pourquoi le rendement passe-t-il de 5,2 % à environ 3,7 % ?", ["Les charges, la taxe foncière et la vacance", "L'impôt sur les revenus fonciers de l'année", "Les intérêts du crédit immobilier du studio"], "a", "7 800 € − 2 300 € = 5 500 €, soit environ 3,7 % de 150 000 €."),
    ],
  },
];
