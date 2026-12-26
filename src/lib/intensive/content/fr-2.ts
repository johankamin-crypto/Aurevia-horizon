/** Module 2 — Crédit et dettes (cours 5 à 8). Exemples fictifs. */
import { q, type IntensiveLesson } from "../types.ts";

const IEFP = { label: "La finance pour tous (IEFP)", url: "https://www.lafinancepourtous.com" };
const BDF = { label: "Mes questions d'argent (Banque de France)", url: "https://www.mesquestionsdargent.fr" };
const BDF_SUR = { label: "Banque de France — surendettement", url: "https://particuliers.banque-france.fr" };
const SP_CREDIT = { label: "Service-Public — argent et crédit", url: "https://www.service-public.gouv.fr" };

export const LESSONS_FR_2: IntensiveLesson[] = [
  {
    n: 5,
    module: 2,
    title: "Comprendre un crédit : taux, TAEG et coût total",
    minutes: 15,
    objective: "Savoir lire une offre de crédit : capital, durée, taux nominal, TAEG, mensualité et coût total.",
    sections: [
      {
        heading: "Les éléments d'un crédit",
        body: "Un crédit associe un capital emprunté, une durée et un taux d'intérêt. La mensualité rembourse à la fois une part du capital et les intérêts. Dans un prêt amortissable classique, à taux fixe et mensualités constantes, la part d'intérêts est plus élevée au début qu'à la fin, puis la part de capital augmente avec le remboursement de la dette. Le tableau d'amortissement, remis avec l'offre, détaille cette répartition échéance par échéance.",
      },
      {
        heading: "Taux nominal et TAEG",
        body: "Le taux nominal sert à calculer les intérêts. Le TAEG (taux annuel effectif global) est plus complet : il intègre les intérêts, les frais de dossier, les frais de garantie et l'assurance lorsqu'elle est exigée. C'est l'indicateur légal qui permet de comparer des offres entre elles. Il ne peut pas dépasser le taux d'usure, plafond publié régulièrement par la Banque de France selon le type et la durée du crédit.",
      },
      {
        heading: "Durée et coût total",
        body: "Allonger la durée réduit la mensualité mais augmente le coût total, car les intérêts courent plus longtemps. Le coût total du crédit est la somme de tout ce qui est payé en plus du capital. Comparer deux offres sur la seule mensualité peut donc induire en erreur. Le délai de rétractation d'un crédit à la consommation est généralement de 14 jours calendaires ; la réforme du 20 novembre 2026 prévoit notamment des prolongations lorsque les informations obligatoires manquent.",
      },
    ],
    example:
      "Exemple fictif : pour 10 000 € empruntés à 6 % (taux nominal, sans frais ni assurance, calcul mensuel au taux de 0,5 % ; taux annuel effectif d'environ 6,17 %), la mensualité est d'environ 304 € sur 3 ans (coût total ≈ 950 €) et d'environ 193 € sur 5 ans (coût total ≈ 1 600 €). La mensualité baisse, le coût total augmente.",
    keyPoints: [
      "La mensualité rembourse du capital et des intérêts ; à taux fixe, la part des intérêts diminue au fil des remboursements.",
      "Le TAEG inclut intérêts, frais et assurance exigée : c'est lui qui sert à comparer.",
      "Le taux d'usure plafonne le TAEG autorisé.",
      "Une durée plus longue réduit la mensualité mais augmente le coût total.",
    ],
    limits: [
      "Les montants de l'exemple sont arrondis et fictifs ; seule l'offre de prêt fait foi.",
      "Ce cours ne dit pas si un crédit est adapté à une situation donnée.",
    ],
    sources: [{ label: "Service-Public — crédit à la consommation", url: "https://www.service-public.gouv.fr/particuliers/vosdroits/F2451" }, BDF, IEFP],
    quiz: [
      q("I5-1", "Quel indicateur permet de comparer des offres de crédit ?", ["Le taux nominal", "Le TAEG", "Le montant de la mensualité"], "b", "Le TAEG intègre intérêts, frais et assurance exigée : c'est l'indicateur légal de comparaison."),
      q("I5-2", "Allonger la durée d'un crédit, à taux égal :", ["Baisse la mensualité et augmente le coût total", "Baisse à la fois la mensualité et le coût total", "Augmente à la fois la mensualité et le coût total"], "a", "Les intérêts courent plus longtemps : chaque mensualité est plus faible mais le total payé augmente."),
      q("I5-3", "Le taux d'usure est :", ["Le taux minimum qu'une banque doit proposer", "Le taux moyen des crédits du trimestre", "Le plafond légal du TAEG"], "c", "Il est publié par la Banque de France et un prêt ne peut pas le dépasser."),
      q("I5-4", "À taux fixe et mensualités constantes, quelle part est plus élevée au début qu'à la fin du prêt ?", ["Du capital", "Des intérêts", "Des frais de dossier"], "b", "La part d'intérêts est élevée au début puis diminue au profit du capital."),
      q("I5-5", "Le délai général de rétractation d'un crédit à la consommation est de :", ["14 jours", "7 jours", "30 jours"], "a", "En principe, 14 jours calendaires ; des exceptions et prolongations existent selon les circonstances."),
    ],
  },
  {
    n: 6,
    module: 2,
    title: "Les intérêts composés, côté épargne et côté dette",
    minutes: 15,
    objective: "Comprendre comment les intérêts produisent eux-mêmes des intérêts, et pourquoi ce mécanisme joue dans les deux sens.",
    sections: [
      {
        heading: "Le mécanisme",
        body: "Avec des intérêts simples, seul le capital de départ rapporte. Avec des intérêts composés, les intérêts gagnés sont ajoutés au capital et produisent à leur tour des intérêts. L'écart entre les deux paraît faible au début, puis grandit avec le temps. Le facteur décisif est la durée : plus elle est longue, plus l'effet de capitalisation est marqué, à taux identique.",
      },
      {
        heading: "La règle de 72",
        body: "La règle de 72 donne un ordre de grandeur du temps nécessaire pour doubler une somme : 72 divisé par le taux annuel. À 4 % par an, il faut environ 18 ans ; à 6 %, environ 12 ans. C'est une approximation pratique, pas un calcul exact. Elle suppose un taux constant et des intérêts réinvestis, ce qui n'est pas le cas des placements dont la valeur varie.",
      },
      {
        heading: "Le revers : les dettes",
        body: "Le même mécanisme s'applique aux dettes. Un découvert ou un crédit renouvelable non remboursé voit les intérêts s'ajouter au solde, qui produit davantage d'intérêts. Avec des taux élevés, une dette peut croître vite si les remboursements couvrent à peine les intérêts. C'est pourquoi les dettes à taux élevé pèsent souvent plus lourd sur un budget que ce que rapporte une épargne sur la même période.",
      },
    ],
    example:
      "Exemple fictif : 5 000 € placés à 4 % par an, intérêts réinvestis, deviennent environ 6 080 € après 5 ans, 7 400 € après 10 ans et 10 960 € après 20 ans. Avec des intérêts simples, on aurait 9 000 € après 20 ans.",
    keyPoints: [
      "Les intérêts composés rapportent aussi sur les intérêts déjà gagnés.",
      "La durée est le facteur qui amplifie le plus l'effet.",
      "Règle de 72 : 72 / taux ≈ nombre d'années pour doubler.",
      "Le mécanisme joue aussi contre l'emprunteur sur les dettes à taux élevé.",
    ],
    limits: [
      "Les calculs supposent un taux constant ; un placement dont la valeur varie peut baisser.",
      "Frais, impôts et inflation réduisent l'effet réel des intérêts composés.",
    ],
    sources: [IEFP, BDF],
    quiz: [
      q("I6-1", "Avec des intérêts composés :", ["Seul le capital de départ produit des intérêts", "Les intérêts gagnés produisent eux-mêmes des intérêts", "Le taux d'intérêt augmente automatiquement chaque année"], "b", "Les intérêts sont ajoutés au capital et produisent à leur tour des intérêts."),
      q("I6-2", "Selon la règle de 72, une somme placée à 6 % par an double en environ :", ["6 ans", "8 ans", "12 ans"], "c", "72 / 6 = 12 ans, ordre de grandeur."),
      q("I6-3", "Quel facteur amplifie le plus l'effet des intérêts composés ?", ["La durée de placement", "Le montant du premier versement", "La fréquence de consultation du compte"], "a", "À taux identique, plus la durée est longue, plus l'effet de capitalisation est fort."),
      q("I6-4", "Une dette dont les remboursements couvrent à peine les intérêts :", ["Diminue régulièrement jusqu'à disparaître", "Peut rester élevée, voire augmenter", "Est automatiquement effacée au bout de 5 ans"], "b", "Si le capital ne baisse pas, les intérêts continuent de courir sur le même solde ou un solde plus élevé."),
      q("I6-5", "La règle de 72 est :", ["Un calcul exact pour tout placement", "Une règle bancaire imposée par la loi", "Une approximation pratique"], "c", "Elle donne un ordre de grandeur en supposant un taux constant."),
    ],
  },
  {
    n: 7,
    module: 2,
    title: "Crédit à la consommation et surendettement",
    minutes: 15,
    objective: "Distinguer les formes de crédit à la consommation, repérer les signaux d'alerte et connaître la procédure de surendettement.",
    sections: [
      {
        heading: "Les formes courantes",
        body: "Le prêt personnel finance un montant fixe, remboursé par mensualités constantes. Le crédit affecté est lié à un achat précis (voiture, électroménager) : si la vente est annulée, le crédit l'est aussi. Le crédit renouvelable met une réserve d'argent à disposition, qui se reconstitue au fil des remboursements ; ses taux sont souvent plus élevés. Le paiement fractionné en plusieurs fois est aussi un crédit, parfois avec frais.",
      },
      {
        heading: "Les signaux d'alerte",
        body: "Certains signaux méritent attention : utiliser un crédit pour rembourser un autre crédit, être à découvert chaque mois, payer des dépenses courantes à crédit, cumuler plusieurs paiements fractionnés, ne plus ouvrir son courrier bancaire. Le taux d'endettement, part des revenus consacrée aux remboursements, donne une mesure de la charge. Plus il est élevé, moins le budget absorbe les imprévus.",
      },
      {
        heading: "La procédure de surendettement",
        body: "Une personne qui ne peut plus faire face à ses dettes non professionnelles peut déposer un dossier de surendettement auprès de la Banque de France. Le dépôt est gratuit et ne nécessite pas d'intermédiaire. Une commission examine la situation et peut proposer un rééchelonnement, une baisse des taux, voire un effacement partiel ou total dans les cas les plus graves. Une inscription au fichier national des incidents de remboursement (FICP) en découle pour une durée limitée.",
      },
    ],
    example:
      "Exemple fictif : un ménage gagne 2 500 € par mois et rembourse 350 € de crédit auto, 150 € de crédit renouvelable et 100 € de paiements fractionnés. Ses remboursements représentent 600 / 2 500 = 24 % de ses revenus.",
    keyPoints: [
      "Le crédit affecté est lié à un achat précis ; le crédit renouvelable est une réserve qui se reconstitue.",
      "Le paiement en plusieurs fois est aussi un crédit.",
      "Rembourser un crédit par un autre crédit est un signal d'alerte.",
      "Le dossier de surendettement se dépose gratuitement auprès de la Banque de France.",
    ],
    limits: [
      "Les conditions précises de la procédure dépendent de la situation. Un entrepreneur individuel relève de règles particulières et peut devoir s'adresser au tribunal compétent, même pour des dettes personnelles.",
      "Ce cours ne remplace pas l'accompagnement d'un point conseil budget ou d'une association spécialisée.",
    ],
    sources: [BDF_SUR, { label: "Service-Public — cas de l'entrepreneur individuel", url: "https://www.service-public.gouv.fr/particuliers/vosdroits/F21680" }, { label: "Service-Public — réforme du crédit à la consommation", url: "https://www.service-public.gouv.fr/particuliers/actualites/A18451" }, BDF],
    quiz: [
      q("I7-1", "Le crédit affecté est :", ["Lié à l'achat d'un bien précis", "Une réserve d'argent qui se reconstitue", "Un prêt sans objet défini, à mensualités fixes"], "a", "Il finance un bien précis ; si la vente est annulée, le crédit l'est aussi."),
      q("I7-2", "Le paiement en plusieurs fois :", ["N'est jamais considéré comme un crédit", "Est aussi une forme de crédit", "Est réservé aux achats de plus de 1 000 €"], "b", "Fractionner un paiement revient à emprunter, parfois avec des frais."),
      q("I7-3", "Lequel est un signal d'alerte ?", ["Avoir une réserve de précaution", "Rembourser un crédit par anticipation", "Rembourser un crédit avec un autre crédit"], "c", "Financer une dette par une autre dette montre souvent une charge trop lourde."),
      q("I7-4", "Le dépôt d'un dossier de surendettement auprès de la Banque de France est :", ["Gratuit et possible sans intermédiaire", "Payant, avec des frais de dossier à régler", "Possible uniquement par l'intermédiaire d'un avocat"], "a", "Le dépôt est gratuit et peut se faire sans intermédiaire."),
      q("I7-5", "Dans l'exemple, le taux d'endettement du ménage est de :", ["14 %", "24 %", "30 %"], "b", "600 € de remboursements / 2 500 € de revenus = 24 %."),
    ],
  },
  {
    n: 8,
    module: 2,
    title: "Les notions du crédit immobilier",
    minutes: 15,
    objective: "Connaître les notions clés d'un prêt immobilier : apport, durée, taux fixe ou variable, assurance emprunteur et taux d'effort.",
    sections: [
      {
        heading: "Apport, durée et taux",
        body: "L'apport personnel est la part du projet financée sans emprunt ; il couvre souvent au moins les frais de notaire et de garantie. La durée d'un prêt immobilier s'étend fréquemment sur 15 à 25 ans. Le taux peut être fixe (identique pendant toute la durée) ou variable (révisé selon un indice, éventuellement plafonné). Un taux fixe donne de la visibilité ; un taux variable peut baisser comme monter.",
      },
      {
        heading: "Le taux d'effort",
        body: "Le taux d'effort (ou taux d'endettement) rapporte l'ensemble des mensualités de crédit, assurance comprise, aux revenus nets avant impôt. En France, une recommandation du Haut Conseil de stabilité financière, devenue contraignante pour les banques, fixe un maximum de 35 % et une durée maximale de 25 ans, avec des dérogations limitées. Le reste à vivre après mensualités est aussi examiné par les établissements prêteurs.",
      },
      {
        heading: "L'assurance emprunteur et les frais annexes",
        body: "L'assurance emprunteur couvre le remboursement en cas de décès, d'invalidité ou parfois d'incapacité. Elle peut représenter une part importante du coût total. L'emprunteur peut choisir une autre assurance que celle de la banque si les garanties sont équivalentes, et la changer en cours de prêt. S'ajoutent les frais de dossier, de garantie (hypothèque ou caution) et, à l'achat, les frais de notaire.",
      },
    ],
    example:
      "Exemple fictif : un couple gagne 4 000 € nets par mois. Avec un plafond de 35 %, la mensualité totale (assurance comprise) de tous ses crédits ne peut en principe pas dépasser 1 400 €. S'il rembourse déjà 200 € de crédit auto, il reste 1 200 € pour un prêt immobilier.",
    keyPoints: [
      "L'apport couvre souvent au minimum les frais de notaire et de garantie.",
      "Taux fixe : visibilité ; taux variable : peut évoluer dans les deux sens.",
      "Le taux d'effort, assurance comprise, est en principe plafonné à 35 % en France.",
      "L'assurance emprunteur peut être choisie ailleurs qu'à la banque, à garanties équivalentes.",
    ],
    limits: [
      "Les règles d'octroi évoluent et chaque banque applique ses propres critères ; elles sont à vérifier au moment du projet.",
      "Ce cours ne dit pas s'il vaut mieux acheter ou louer : cela dépend de chaque situation.",
    ],
    sources: [{ label: "Service-Public", url: "https://www.service-public.gouv.fr" }, { label: "Haut Conseil de stabilité financière", url: "https://www.economie.gouv.fr/hcsf" }, IEFP],
    quiz: [
      q("I8-1", "Un taux fixe signifie que :", ["Le taux reste le même pendant toute la durée du prêt", "Le taux est révisé chaque année selon un indice", "Le taux suit l'inflation, dans la limite d'un plafond"], "a", "Le taux fixe ne change pas, ce qui donne de la visibilité sur les mensualités."),
      q("I8-2", "Le plafond de taux d'effort recommandé par le HCSF est de :", ["33 %, hors assurance", "35 %, assurance comprise", "40 %, assurance comprise"], "b", "35 % des revenus, assurance emprunteur comprise, avec des dérogations limitées."),
      q("I8-3", "L'assurance emprunteur :", ["Doit obligatoirement être souscrite auprès de la banque prêteuse", "Ne peut plus être changée après la signature", "Peut être choisie ailleurs, à garanties équivalentes"], "c", "La délégation d'assurance est possible si les garanties sont équivalentes."),
      q("I8-4", "Un taux variable peut :", ["Seulement baisser", "Baisser comme monter", "Seulement monter"], "b", "Il évolue selon un indice de référence, éventuellement avec un plafond."),
      q("I8-5", "Dans l'exemple, quelle mensualité reste disponible pour le prêt immobilier ?", ["1 200 €", "1 400 €", "1 600 €"], "a", "35 % de 4 000 € = 1 400 €, moins 200 € de crédit auto déjà en cours."),
    ],
  },
];
