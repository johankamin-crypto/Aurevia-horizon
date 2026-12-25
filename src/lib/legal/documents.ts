/**
 * Mentions légales, CGV et politique de confidentialité — fr, en, es.
 * Module PUR (testable sans Next). Les informations d'identité viennent
 * uniquement de identity.ts. La version française fait foi.
 */
import type { Locale } from "../i18n/config.ts";
import { HOSTS, MEDIATOR, PUBLISHER as P, TECH_LOG_RETENTION_DAYS as LOGS } from "./identity.ts";

export type LegalSection = { title: string; paragraphs: string[] };
export type LegalDoc = { title: string; intro: string; sections: LegalSection[] };
export type LegalDocId = "mentions" | "cgv" | "privacy";

export const LEGAL_ROUTES: Record<LegalDocId, string> = {
  mentions: "/mentions-legales",
  cgv: "/cgv",
  privacy: "/confidentialite",
};

const host = (h: { name: string; address: string; website: string; contact?: string }) =>
  `${h.name}, ${h.address} (${h.website}${h.contact ? ` — ${h.contact}` : ""})`;

const phoneFr = P.phone ?? "[À COMPLÉTER — numéro de téléphone]";
const phoneEn = P.phone ?? "[TO BE COMPLETED — telephone number]";
const phoneEs = P.phone ?? "[PENDIENTE — número de teléfono]";

/** Modèle de formulaire de rétractation (annexe à l'article R221-1 du Code de la consommation). */
const withdrawalFormFr = `Modèle de formulaire de rétractation (à compléter et renvoyer uniquement si vous souhaitez vous rétracter) — À l'attention de ${P.legalName}, ${P.address}, ${P.email} : « Je vous notifie par la présente ma rétractation du contrat portant sur la prestation de services ci-dessous : abonnement Aurevia Horizon. Commandé le : … Nom du consommateur : … Adresse du consommateur : … Signature du consommateur (uniquement en cas de notification sur papier) : … Date : … »`;
const withdrawalFormEn = `Model withdrawal form (complete and return this form only if you wish to withdraw from the contract) — To ${P.legalName}, ${P.address}, ${P.email}: “I hereby give notice that I withdraw from my contract for the provision of the following service: Aurevia Horizon subscription. Ordered on: … Name of consumer: … Address of consumer: … Signature of consumer (only if this form is notified on paper): … Date: …”`;
const withdrawalFormEs = `Modelo de formulario de desistimiento (complete y envíe este formulario solo si desea desistir del contrato) — A la atención de ${P.legalName}, ${P.address}, ${P.email}: «Por la presente le comunico que desisto de mi contrato de prestación del siguiente servicio: suscripción a Aurevia Horizon. Pedido el: … Nombre del consumidor: … Dirección del consumidor: … Firma del consumidor (solo si el formulario se presenta en papel): … Fecha: …»`;

const mediatorFr = MEDIATOR
  ? `${MEDIATOR.name}, ${MEDIATOR.address} — ${MEDIATOR.website}.`
  : "[À COMPLÉTER — adhésion à un médiateur référencé par la CECMC en cours.]";
const mediatorEn = MEDIATOR
  ? `${MEDIATOR.name}, ${MEDIATOR.address} — ${MEDIATOR.website}.`
  : "[TO BE COMPLETED — membership of a mediator approved by the French CECMC in progress.]";
const mediatorEs = MEDIATOR
  ? `${MEDIATOR.name}, ${MEDIATOR.address} — ${MEDIATOR.website}.`
  : "[PENDIENTE — adhesión en curso a un mediador homologado por la CECMC francesa.]";

// ===================================================================== FR
const fr: Record<LegalDocId, LegalDoc> = {
  mentions: {
    title: "Mentions légales",
    intro: "Informations exigées par l'article 6 de la loi n° 2004-575 du 21 juin 2004 pour la confiance dans l'économie numérique (LCEN).",
    sections: [
      {
        title: "Éditeur du service",
        paragraphs: [
          `Aurevia Horizon est édité par ${P.legalName}, ${P.status.fr}.`,
          `Siège : ${P.address}.`,
          `SIREN : ${P.siren} — SIRET : ${P.siret} — immatriculé au ${P.register} — code APE ${P.apeCode}.`,
          `N° de TVA intracommunautaire : ${P.vatNumber}.`,
          `Contact : ${P.email} — téléphone : ${phoneFr}.`,
          `Directeur de la publication : ${P.publicationDirector}.`,
        ],
      },
      {
        title: "Hébergement",
        paragraphs: [
          `Application : ${host(HOSTS.vercel)}. Les fonctions serveur sont exécutées dans la région de Paris (France).`,
          `Base de données et authentification : ${host(HOSTS.supabase)}. Les données sont stockées dans la région Paris (eu-west-3).`,
        ],
      },
      {
        title: "Nature du service",
        paragraphs: [
          "Aurevia Horizon est un outil d'information, de suivi déclaratif et d'éducation financière.",
          "L'éditeur n'est ni conseiller en investissements financiers (CIF), ni prestataire de services d'investissement (PSI), ni intermédiaire en opérations de banque. Aucun contenu ne constitue un conseil en investissement personnalisé, ni une recommandation d'acheter ou de vendre un instrument financier. Investir comporte un risque de perte en capital.",
          "Les données de marché affichées sont indicatives et datées. Les montants du journal sont saisis par les membres et ne représentent pas des positions réelles.",
        ],
      },
      {
        title: "Propriété intellectuelle",
        paragraphs: [
          "La marque Aurevia, les textes, les cours, le glossaire, la structure et le code du service sont protégés. Toute reproduction ou réutilisation substantielle sans autorisation écrite de l'éditeur est interdite.",
        ],
      },
      {
        title: "Médiation de la consommation",
        paragraphs: [`Médiateur de la consommation : ${mediatorFr}`, "Les conditions de recours à la médiation sont décrites dans les conditions générales de vente."],
      },
      {
        title: "Données personnelles",
        paragraphs: ["Le traitement des données personnelles est décrit dans la politique de confidentialité."],
      },
    ],
  },

  cgv: {
    title: "Conditions générales de vente et d'utilisation",
    intro: `Les présentes conditions s'appliquent à toute utilisation d'Aurevia Horizon et à toute souscription d'une offre payante auprès de ${P.legalName}, ${P.status.fr}, SIRET ${P.siret}, ${P.address}, ${P.email}, téléphone : ${phoneFr} (« l'éditeur »).`,
    sections: [
      {
        title: "1. Objet du service",
        paragraphs: [
          "Aurevia Horizon permet de tenir un journal d'investissement déclaratif, de consulter des fiches d'information sur des actifs, d'analyser le chevauchement de fonds, de suivre des cours d'éducation financière et, pour les abonnés, un programme intensif de 24 cours (un nouveau cours débloqué chaque semaine, chacun suivi d'un quiz).",
          "Lorsqu'il est disponible, le guide pédagogique répond à partir de contenus éditoriaux prédéfinis ; une intelligence artificielle facultative peut sélectionner un contenu, sans produire de réponse libre. Il ne constitue pas un conseil en investissement.",
          "La rubrique Immobilier présente de façon factuelle des plateformes de financement participatif agréées et des projets publiés par elles. Certains liens vers ces plateformes sont des liens de parrainage : ils sont signalés par la mention « Publicité » et l'éditeur peut percevoir une récompense lorsqu'un membre s'inscrit par leur intermédiaire. Seules les informations de la plateforme font foi.",
          "Le service est purement informatif et pédagogique. Il ne fournit aucun conseil en investissement personnalisé, ne passe aucun ordre, ne détient aucun fonds et ne garantit aucun résultat financier. Les décisions d'investissement relèvent de la seule responsabilité du membre.",
        ],
      },
      {
        title: "2. Compte et accès gratuit",
        paragraphs: [
          "La création d'un compte se fait par lien de connexion envoyé à l'adresse e-mail du membre. Le membre garantit l'exactitude de cette adresse et la confidentialité de l'accès à sa messagerie.",
          "L'accès à la formation (cours et glossaire) est gratuit et sans limite de durée.",
          "Le service est réservé aux personnes majeures (18 ans ou plus) capables de contracter.",
        ],
      },
      {
        title: "3. Offres payantes et prix",
        paragraphs: [
          "Les fonctionnalités avancées sont accessibles par un abonnement unique, au choix : 12,99 € par mois, ou 142,89 € par an. Le contenu de l'abonnement et son prix sont présentés sur la page des offres au moment de la commande.",
          `Les prix sont indiqués en euros toutes taxes comprises (TVA française au taux de ${P.vatRate}). Une facture est mise à disposition après chaque paiement.`,
          "L'éditeur peut faire évoluer ses prix ; tout changement est notifié au moins 30 jours avant la prochaine échéance et le membre peut résilier avant son application.",
        ],
      },
      {
        title: "4. Commande et paiement",
        paragraphs: [
          `Le paiement est réalisé par carte bancaire via le prestataire ${HOSTS.stripe.name}. L'éditeur n'a jamais accès aux numéros de carte.`,
          "Le contrat est conclu à la confirmation du paiement par le prestataire. L'accès aux fonctionnalités payantes est ouvert dès cette confirmation.",
        ],
      },
      {
        title: "5. Durée, renouvellement et résiliation",
        paragraphs: [
          "L'abonnement est conclu pour la période choisie (un mois ou un an) et se renouvelle automatiquement pour une durée identique, sauf résiliation.",
          "Pour l'abonnement annuel, l'éditeur informe le membre, par un e-mail dédié envoyé au plus tôt trois mois et au plus tard un mois avant l'échéance, de la possibilité de ne pas reconduire le contrat (article L215-1 du Code de la consommation). À défaut de cette information, le membre peut résilier gratuitement à tout moment à compter de la reconduction ; les sommes versées pour la période postérieure à la résiliation lui sont alors remboursées.",
          "Le membre peut résilier à tout moment, sans frais, depuis « Résilier ou gérer mon abonnement » dans son espace Compte. La résiliation prend effet à la fin de la période en cours ; l'accès payant reste ouvert jusqu'à cette date et l'accès gratuit à la formation est conservé. Un e-mail confirme la résiliation et la date à laquelle elle prend effet (article L215-1-1 du Code de la consommation).",
        ],
      },
      {
        title: "6. Droit de rétractation",
        paragraphs: [
          "Le membre consommateur dispose d'un délai de 14 jours à compter de la souscription pour se rétracter, sans motif (articles L221-18 et suivants du Code de la consommation).",
          `Pour l'exercer, il suffit d'adresser une déclaration claire à ${P.email} (par exemple : « Je me rétracte de mon abonnement Aurevia Horizon souscrit le [date] »). L'éditeur rembourse l'intégralité des sommes versées au plus tard 14 jours après réception, par le même moyen de paiement.`,
          "Le membre peut aussi utiliser le modèle de formulaire ci-dessous, sans que cela soit obligatoire.",
          "Lorsque la souscription en ligne est ouverte, vous pouvez également utiliser « Renoncer au contrat ici », accessible depuis le pied de page et les présentes CGV, ou directement à l'adresse /retractation. Après confirmation de la déclaration en ligne, l'éditeur adresse un accusé sur support durable comprenant son contenu, la date et l'heure de soumission.",
          withdrawalFormFr,
        ],
      },
      {
        title: "7. Garantie légale de conformité",
        paragraphs: [
          "Le membre consommateur bénéficie de la garantie légale de conformité des contenus et services numériques (articles L224-25-1 et suivants du Code de la consommation). En cas de défaut, il peut demander la mise en conformité du service, ou à défaut une réduction du prix ou la résolution du contrat.",
        ],
      },
      {
        title: "8. Responsabilités",
        paragraphs: [
          "Les informations, cours et données de marché sont fournis à titre indicatif. Ils peuvent être incomplets ou décalés dans le temps et sont toujours datés. Aucune performance passée ou future n'est garantie.",
          "L'éditeur met en œuvre des moyens raisonnables pour assurer la disponibilité et la sécurité du service, sans pouvoir garantir une disponibilité ininterrompue. Sa responsabilité ne saurait être engagée au titre des décisions d'investissement prises par le membre.",
          "Le membre s'engage à ne pas détourner le service (accès non autorisé, extraction massive, contenus illicites). En cas de manquement grave, l'éditeur peut suspendre le compte après notification.",
        ],
      },
      {
        title: "9. Données personnelles",
        paragraphs: ["Le traitement des données personnelles est décrit dans la politique de confidentialité, qui fait partie des présentes conditions."],
      },
      {
        title: "10. Réclamations et médiation",
        paragraphs: [
          `Toute réclamation peut être adressée à ${P.email}. L'éditeur s'efforce d'y répondre sous 15 jours.`,
          `À défaut de solution amiable, le membre consommateur peut recourir gratuitement au médiateur de la consommation : ${mediatorFr}`,
        ],
      },
      {
        title: "11. Droit applicable",
        paragraphs: [
          "Les présentes conditions sont soumises au droit français. Le consommateur conserve le bénéfice des dispositions impératives de la loi de son pays de résidence. En cas de litige, le consommateur peut saisir la juridiction du lieu où il demeurait lors de la conclusion du contrat ou de la survenance du fait dommageable.",
          "En cas de différence entre les versions linguistiques, la version française fait foi.",
        ],
      },
    ],
  },

  privacy: {
    title: "Politique de confidentialité",
    intro: "Cette politique explique quelles données personnelles sont traitées par Aurevia Horizon, pourquoi, combien de temps, et comment exercer vos droits (règlement (UE) 2016/679 « RGPD » et loi Informatique et Libertés).",
    sections: [
      {
        title: "Responsable du traitement",
        paragraphs: [`${P.legalName}, ${P.status.fr}, ${P.address} — ${P.email}.`],
      },
      {
        title: "Données traitées",
        paragraphs: [
          "Compte : adresse e-mail, langue choisie, rôle, formule et dates d'abonnement.",
          "Contenus saisis par le membre : lignes du journal d'investissement déclaratif et leurs révisions, préférences d'alertes, progression dans les cours.",
          "Apprentissage : réponses au questionnaire de départ (point de départ, niveau ressenti), résultats des quiz, inscription et progression dans le programme intensif.",
          "Guide pédagogique (lorsqu'il est disponible) : les questions posées et les réponses générées. Merci de ne pas y saisir d'informations sensibles (santé, coordonnées bancaires, etc.).",
          "Résumé du journal par le guide : à la demande du membre, les montants déclarés sont calculés dans l’application par enveloppe et par devise, sans thèses personnelles ni critères de révision. Aucun résumé du journal ni historique de conversation n’est transmis au fournisseur IA.",
          "Paiement : identifiants client et d'abonnement attribués par le prestataire de paiement, statut des paiements. Les données de carte sont traitées uniquement par ce prestataire.",
          "Rétractation : nom, prénom, coordonnées électroniques indiquées, détails du contrat fournis, déclaration, date et heure de remise, statut de l'accusé et examen par l'éditeur. Aucune donnée bancaire ni motif n'est requis.",
          "Données techniques : journaux de connexion et de sécurité (dont l'adresse IP), compteurs anti-abus, historique d'envoi des e-mails.",
          "Le service ne demande aucune donnée relative à vos comptes bancaires ou titres réels.",
        ],
      },
      {
        title: "Finalités et bases légales",
        paragraphs: [
          "Fournir le service, gérer le compte et l'abonnement, envoyer les e-mails de connexion et les alertes choisies : exécution du contrat.",
          "Répondre aux questions posées au guide pédagogique, y compris le résumé factuel du journal : exécution du contrat (fonction utilisée à la demande du membre).",
          "Facturation, comptabilité et traitement de l’exercice du droit de rétractation : obligations légales.",
          "Sécurité, prévention des abus et traçabilité des actions d'administration : intérêt légitime de l'éditeur.",
          "Aucune donnée n'est vendue, ni utilisée pour de la publicité ciblée ou pour une décision automatisée produisant des effets juridiques.",
        ],
      },
      {
        title: "Durées de conservation",
        paragraphs: [
          "Données du compte et contenus : pendant toute la durée du compte, puis supprimées dans un délai de 3 mois après la clôture du compte.",
          "Vous pouvez supprimer à tout moment et définitivement vos lignes de journal depuis votre espace.",
          "Échanges avec le guide pédagogique : 30 jours, puis suppression automatique ; métadonnées de consommation sans contenu (identifiant de compte, date, état) conservées 48 heures pour les quotas, distinctes de l’historique effaçable.",
          `Journaux techniques (événements de paiement traités, historique des alertes) : ${LOGS} jours.`,
          "Déclarations de rétractation et preuves de réception : pendant le traitement de la demande, puis selon les délais légaux de preuve et de prescription applicables.",
          "Pièces comptables et factures : 10 ans (article L123-22 du Code de commerce).",
        ],
      },
      {
        title: "Destinataires et sous-traitants",
        paragraphs: [
          "Les données sont accessibles à l'éditeur seul et aux prestataires techniques suivants, dans la limite de leurs missions :",
          `Hébergement de l'application : ${host(HOSTS.vercel)}.`,
          `Base de données et authentification (stockage à Paris) : ${host(HOSTS.supabase)}.`,
          `Paiement : ${host(HOSTS.stripe)}.`,
          `Envoi des e-mails : ${host(HOSTS.resend)}.`,
          `Limitation de débit (anti-abus) : ${host(HOSTS.upstash)}.`,
          `Routage IA facultatif (uniquement s’il est activé) : passerelle de ${HOSTS.vercel.name}, puis modèle de ${host(HOSTS.anthropic)}. Une question générale peut être transmise pour choisir un contenu pédagogique. Aucun résumé du journal, profil, historique de conversation, adresse e-mail ou nom de compte n’est ajouté à cet envoi. N’indiquez pas d’informations personnelles dans les questions.`,
        ],
      },
      {
        title: "Transferts hors de l'Union européenne",
        paragraphs: [
          "Certains prestataires sont établis hors de l'Union européenne (États-Unis, Singapour). Ces transferts sont encadrés par le cadre de protection des données UE–États-Unis (Data Privacy Framework) lorsque le prestataire y est certifié, ou à défaut par les clauses contractuelles types de la Commission européenne.",
        ],
      },
      {
        title: "Cookies",
        paragraphs: [
          "Le service n'utilise que des cookies strictement nécessaires : maintien de la session de connexion et mémorisation de la langue choisie. Ils sont exemptés de consentement. Aucun cookie publicitaire ni de mesure d'audience tierce n'est déposé.",
        ],
      },
      {
        title: "Vos droits",
        paragraphs: [
          "Vous disposez des droits d'accès, de rectification, d'effacement, de limitation, de portabilité et d'opposition, ainsi que du droit de définir des directives sur le sort de vos données après votre décès.",
          `Pour les exercer, ou pour demander la clôture de votre compte, écrivez à ${P.email}. Une réponse vous est apportée dans un délai d'un mois.`,
          "Vous pouvez introduire une réclamation auprès de la CNIL (www.cnil.fr).",
        ],
      },
      {
        title: "Sécurité",
        paragraphs: [
          "Les accès sont contrôlés côté serveur et en base de données (sécurité au niveau des lignes), les échanges sont chiffrés (HTTPS) et les clés techniques ne sont jamais exposées dans le navigateur.",
        ],
      },
    ],
  },
};

// ===================================================================== EN
const en: Record<LegalDocId, LegalDoc> = {
  mentions: {
    title: "Legal notice",
    intro: "Information required by Article 6 of French Law No. 2004-575 of 21 June 2004 on confidence in the digital economy (LCEN).",
    sections: [
      {
        title: "Publisher",
        paragraphs: [
          `Aurevia Horizon is published by ${P.legalName}, ${P.status.en}.`,
          `Registered office: ${P.address}.`,
          `SIREN: ${P.siren} — SIRET: ${P.siret} — registered with the French National Business Register (RNE) — APE code ${P.apeCode}.`,
          `EU VAT number: ${P.vatNumber}.`,
          `Contact: ${P.email} — telephone: ${phoneEn}.`,
          `Director of publication: ${P.publicationDirector}.`,
        ],
      },
      {
        title: "Hosting",
        paragraphs: [
          `Application: ${host(HOSTS.vercel)}. Server functions run in the Paris (France) region.`,
          `Database and authentication: ${host(HOSTS.supabase)}. Data is stored in the Paris region (eu-west-3).`,
        ],
      },
      {
        title: "Nature of the service",
        paragraphs: [
          "Aurevia Horizon is a tool for information, self-reported tracking and financial education.",
          "The publisher is not a financial investment adviser (CIF), an investment services provider (PSI) or a banking intermediary. No content constitutes personalised investment advice or a recommendation to purchase or sell a financial instrument. Investing carries a risk of capital loss.",
          "Market data shown is indicative and dated. Journal amounts are entered by members and do not represent actual positions.",
        ],
      },
      {
        title: "Intellectual property",
        paragraphs: [
          "The Aurevia brand, texts, courses, glossary, structure and code of the service are protected. Any substantial reproduction or reuse without the publisher's written permission is prohibited.",
        ],
      },
      {
        title: "Consumer mediation",
        paragraphs: [`Consumer mediator: ${mediatorEn}`, "How to use mediation is described in the terms and conditions of sale."],
      },
      {
        title: "Personal data",
        paragraphs: ["The processing of personal data is described in the privacy policy."],
      },
    ],
  },

  cgv: {
    title: "Terms and conditions of sale and use",
    intro: `These terms apply to any use of Aurevia Horizon and to any subscription to a paid plan with ${P.legalName}, ${P.status.en}, SIRET ${P.siret}, ${P.address}, ${P.email}, telephone: ${phoneEn} (“the publisher”).`,
    sections: [
      {
        title: "1. Purpose of the service",
        paragraphs: [
          "Aurevia Horizon lets members keep a self-reported investment journal, read information sheets on assets, analyse fund overlap, follow financial education courses and, for subscribers, an intensive programme of 24 lessons (a new lesson unlocked each week, each followed by a quiz).",
          "When available, the learning guide replies from predefined editorial content; optional artificial intelligence may select that content without generating free-form answers. It does not provide investment advice.",
          "The Real estate section presents, factually, authorised crowdfunding platforms and the projects they publish. Some links to these platforms are referral links: they are marked “Advertising” and the publisher may receive a reward when a member signs up through them. Only the platform's own information is authoritative.",
          "The service is purely informative and educational. It provides no personalised investment advice, places no orders, holds no funds and guarantees no financial outcome. Investment decisions remain the member's sole responsibility.",
        ],
      },
      {
        title: "2. Account and free access",
        paragraphs: [
          "An account is created through a sign-in link sent to the member's e-mail address. The member is responsible for the accuracy of that address and for keeping access to their mailbox confidential.",
          "Access to learning (courses and glossary) is free, with no time limit.",
          "The service is reserved for adults (18 or over) with legal capacity to contract.",
        ],
      },
      {
        title: "3. Paid plans and prices",
        paragraphs: [
          "Advanced features are available through a single subscription, at your choice: €12.99 per month, or €142.89 per year. The content and price of the subscription are shown on the plans page at the time of ordering.",
          `Prices are stated in euros including all taxes (French VAT at ${P.vatRate}). An invoice is made available after each payment.`,
          "The publisher may change its prices; any change is notified at least 30 days before the next renewal and the member may cancel before it applies.",
        ],
      },
      {
        title: "4. Ordering and payment",
        paragraphs: [
          `Payment is made by card through the payment provider ${HOSTS.stripe.name}. The publisher never has access to card numbers.`,
          "The contract is formed when the provider confirms payment. Access to paid features opens as soon as this confirmation is received.",
        ],
      },
      {
        title: "5. Term, renewal and cancellation",
        paragraphs: [
          "The subscription runs for the chosen period (one month or one year) and renews automatically for the same period unless cancelled.",
          "For the annual subscription, the publisher informs the member, by a dedicated e-mail sent no earlier than three months and no later than one month before the renewal date, of the option not to renew the contract (Article L215-1 of the French Consumer Code). Failing this, the member may cancel free of charge at any time from the renewal; sums paid for the period after cancellation are then refunded.",
          "The member may cancel at any time, free of charge, from “Cancel or manage my subscription” in their Account area. Cancellation takes effect at the end of the current period; paid access remains open until then and free access to learning is kept. An e-mail confirms the cancellation and the date it takes effect (Article L215-1-1 of the French Consumer Code).",
        ],
      },
      {
        title: "6. Right of withdrawal",
        paragraphs: [
          "A consumer member has 14 days from subscription to withdraw, without giving a reason (Articles L221-18 et seq. of the French Consumer Code).",
          `To do so, simply send a clear statement to ${P.email} (for example: “I withdraw from my Aurevia Horizon subscription taken out on [date]”). The publisher refunds all sums paid within 14 days of receipt, using the same means of payment.`,
          "The member may also use the model form below, but is not required to.",
          "When online subscriptions are open, you may also use “Withdraw from your contract here” in the footer and these terms, or go directly to /retractation. After confirming the online declaration, the publisher sends an acknowledgement on a durable medium including its content, submission date and time.",
          withdrawalFormEn,
        ],
      },
      {
        title: "7. Legal guarantee of conformity",
        paragraphs: [
          "A consumer member benefits from the legal guarantee of conformity for digital content and services (Articles L224-25-1 et seq. of the French Consumer Code). In case of a defect, they may request that the service be brought into conformity or, failing that, a price reduction or termination of the contract.",
        ],
      },
      {
        title: "8. Liability",
        paragraphs: [
          "Information, courses and market data are provided for guidance only. They may be incomplete or delayed and are always dated. No past or future performance is guaranteed.",
          "The publisher uses reasonable means to keep the service available and secure but cannot guarantee uninterrupted availability. The publisher cannot be held liable for investment decisions made by the member.",
          "The member agrees not to misuse the service (unauthorised access, mass extraction, unlawful content). In case of serious breach, the publisher may suspend the account after notice.",
        ],
      },
      {
        title: "9. Personal data",
        paragraphs: ["The processing of personal data is described in the privacy policy, which forms part of these terms."],
      },
      {
        title: "10. Complaints and mediation",
        paragraphs: [
          `Any complaint can be sent to ${P.email}. The publisher aims to reply within 15 days.`,
          `If no amicable solution is found, a consumer member may refer the matter free of charge to the consumer mediator: ${mediatorEn}`,
        ],
      },
      {
        title: "11. Governing law",
        paragraphs: [
          "These terms are governed by French law. Consumers keep the benefit of the mandatory provisions of the law of their country of residence. In case of dispute, consumers may bring proceedings before the court of the place where they lived when the contract was concluded or where the harmful event occurred.",
          "In case of discrepancy between language versions, the French version prevails.",
        ],
      },
    ],
  },

  privacy: {
    title: "Privacy policy",
    intro: "This policy explains which personal data Aurevia Horizon processes, why, for how long, and how to exercise your rights (Regulation (EU) 2016/679 “GDPR” and the French Data Protection Act).",
    sections: [
      {
        title: "Data controller",
        paragraphs: [`${P.legalName}, ${P.status.en}, ${P.address} — ${P.email}.`],
      },
      {
        title: "Data processed",
        paragraphs: [
          "Account: e-mail address, chosen language, role, plan and subscription dates.",
          "Content entered by the member: self-reported investment journal lines and their reviews, alert preferences, course progress.",
          "Learning: answers to the starting questionnaire (starting point, self-assessed level), quiz results, enrolment and progress in the intensive programme.",
          "Learning guide (when available): the questions asked and the generated answers. Please do not enter sensitive information (health, bank details, etc.).",
          "Journal summary by the guide: at the member’s request, declared amounts are calculated within the application by account and currency, without personal theses or review criteria. Neither journal summaries nor conversation history are sent to the AI provider.",
          "Payment: customer and subscription identifiers assigned by the payment provider, payment status. Card data is processed only by that provider.",
          "Withdrawal: first and last names, supplied email contacts, supplied contract details, declaration, submission date and time, receipt status and publisher review. No bank data or reason is required.",
          "Technical data: sign-in and security logs (including IP address), anti-abuse counters, e-mail sending history.",
          "The service does not ask for any data about your actual bank or securities accounts.",
        ],
      },
      {
        title: "Purposes and legal bases",
        paragraphs: [
          "Providing the service, managing the account and subscription, sending sign-in e-mails and the alerts you choose: performance of the contract.",
          "Answering questions put to the learning guide, including the factual journal summary: performance of the contract (a feature used at the member's request).",
          "Invoicing, accounting and handling the exercise of the right of withdrawal: legal obligations.",
          "Security, abuse prevention and traceability of administrative actions: the publisher's legitimate interest.",
          "No data is sold, or used for targeted advertising or for automated decisions producing legal effects.",
        ],
      },
      {
        title: "Retention periods",
        paragraphs: [
          "Account data and content: for as long as the account exists, then deleted within 3 months of account closure.",
          "You can permanently delete your journal lines at any time from your area.",
          "Conversations with the learning guide: 30 days, then automatically deleted; content-free usage metadata (account identifier, date, state) are kept for 48 hours for quotas, separately from deletable history.",
          `Technical logs (processed payment events, alert history): ${LOGS} days.`,
          "Withdrawal declarations and acknowledgements: during handling of the request, then according to applicable legal evidence and limitation periods.",
          "Accounting records and invoices: 10 years (Article L123-22 of the French Commercial Code).",
        ],
      },
      {
        title: "Recipients and processors",
        paragraphs: [
          "Data is accessible only to the publisher and to the following technical providers, within the limits of their tasks:",
          `Application hosting: ${host(HOSTS.vercel)}.`,
          `Database and authentication (stored in Paris): ${host(HOSTS.supabase)}.`,
          `Payment: ${host(HOSTS.stripe)}.`,
          `E-mail delivery: ${host(HOSTS.resend)}.`,
          `Rate limiting (anti-abuse): ${host(HOSTS.upstash)}.`,
          `Optional AI routing (only when enabled): gateway of ${HOSTS.vercel.name}, then model of ${host(HOSTS.anthropic)}. A general question may be sent to select educational content. No journal summary, profile, conversation history, account email or name is added to that request. Do not enter personal information in questions.`,
        ],
      },
      {
        title: "Transfers outside the European Union",
        paragraphs: [
          "Some providers are established outside the European Union (United States, Singapore). These transfers are covered by the EU–US Data Privacy Framework where the provider is certified, or otherwise by the European Commission's standard contractual clauses.",
        ],
      },
      {
        title: "Cookies",
        paragraphs: [
          "The service only uses strictly necessary cookies: keeping you signed in and remembering your chosen language. They are exempt from consent. No advertising or third-party analytics cookies are set.",
        ],
      },
      {
        title: "Your rights",
        paragraphs: [
          "You have the rights of access, rectification, erasure, restriction, portability and objection, as well as the right to set instructions on what happens to your data after your death.",
          `To exercise them, or to ask for your account to be closed, write to ${P.email}. You will receive a reply within one month.`,
          "You can lodge a complaint with the French data protection authority, the CNIL (www.cnil.fr), or with the authority of your country.",
        ],
      },
      {
        title: "Security",
        paragraphs: [
          "Access is checked on the server and in the database (row-level security), traffic is encrypted (HTTPS) and technical keys are never exposed in the browser.",
        ],
      },
    ],
  },
};

// ===================================================================== ES
const es: Record<LegalDocId, LegalDoc> = {
  mentions: {
    title: "Aviso legal",
    intro: "Información exigida por el artículo 6 de la ley francesa n.º 2004-575, de 21 de junio de 2004, sobre la confianza en la economía digital (LCEN).",
    sections: [
      {
        title: "Editor del servicio",
        paragraphs: [
          `Aurevia Horizon es editado por ${P.legalName}, ${P.status.es}.`,
          `Domicilio social: ${P.address}.`,
          `SIREN: ${P.siren} — SIRET: ${P.siret} — inscrito en el Registro Nacional de Empresas francés (RNE) — código APE ${P.apeCode}.`,
          `N.º de IVA intracomunitario: ${P.vatNumber}.`,
          `Contacto: ${P.email} — teléfono: ${phoneEs}.`,
          `Director de la publicación: ${P.publicationDirector}.`,
        ],
      },
      {
        title: "Alojamiento",
        paragraphs: [
          `Aplicación: ${host(HOSTS.vercel)}. Las funciones del servidor se ejecutan en la región de París (Francia).`,
          `Base de datos y autenticación: ${host(HOSTS.supabase)}. Los datos se almacenan en la región de París (eu-west-3).`,
        ],
      },
      {
        title: "Naturaleza del servicio",
        paragraphs: [
          "Aurevia Horizon es una herramienta de información, seguimiento declarativo y educación financiera.",
          "El editor no es asesor de inversiones financieras (CIF), ni proveedor de servicios de inversión (PSI), ni intermediario bancario. Ningún contenido constituye asesoramiento de inversión personalizado ni una recomendación para comprar o vender un instrumento financiero. Invertir conlleva un riesgo de pérdida de capital.",
          "Los datos de mercado mostrados son indicativos y están fechados. Los importes del diario los introducen los miembros y no representan posiciones reales.",
        ],
      },
      {
        title: "Propiedad intelectual",
        paragraphs: [
          "La marca Aurevia, los textos, los cursos, el glosario, la estructura y el código del servicio están protegidos. Queda prohibida toda reproducción o reutilización sustancial sin autorización escrita del editor.",
        ],
      },
      {
        title: "Mediación de consumo",
        paragraphs: [`Mediador de consumo: ${mediatorEs}`, "Las condiciones para recurrir a la mediación se describen en las condiciones generales de venta."],
      },
      {
        title: "Datos personales",
        paragraphs: ["El tratamiento de los datos personales se describe en la política de privacidad."],
      },
    ],
  },

  cgv: {
    title: "Condiciones generales de venta y de uso",
    intro: `Estas condiciones se aplican a todo uso de Aurevia Horizon y a toda suscripción de una oferta de pago con ${P.legalName}, ${P.status.es}, SIRET ${P.siret}, ${P.address}, ${P.email}, teléfono: ${phoneEs} («el editor»).`,
    sections: [
      {
        title: "1. Objeto del servicio",
        paragraphs: [
          "Aurevia Horizon permite llevar un diario de inversión declarativo, consultar fichas informativas sobre activos, analizar el solapamiento de fondos, seguir cursos de educación financiera y, para los suscriptores, un programa intensivo de 24 lecciones (una nueva lección desbloqueada cada semana, cada una seguida de un cuestionario).",
          "Cuando está disponible, la guía pedagógica responde a partir de contenidos editoriales predefinidos; la inteligencia artificial opcional puede seleccionar contenidos, sin generar respuestas libres. No constituye asesoramiento de inversión.",
          "La sección Inmobiliario presenta de forma objetiva plataformas de financiación participativa autorizadas y los proyectos que publican. Algunos enlaces a estas plataformas son enlaces de recomendación: se señalan con la mención «Publicidad» y el editor puede recibir una recompensa cuando un miembro se registra a través de ellos. Solo la información de la plataforma es determinante.",
          "El servicio es puramente informativo y pedagógico. No presta asesoramiento de inversión personalizado, no transmite órdenes, no custodia fondos y no garantiza ningún resultado financiero. Las decisiones de inversión son responsabilidad exclusiva del miembro.",
        ],
      },
      {
        title: "2. Cuenta y acceso gratuito",
        paragraphs: [
          "La cuenta se crea mediante un enlace de acceso enviado a la dirección de correo del miembro. El miembro responde de la exactitud de esa dirección y de la confidencialidad del acceso a su buzón.",
          "El acceso a la formación (cursos y glosario) es gratuito y sin límite de tiempo.",
          "El servicio está reservado a personas mayores de edad (18 años o más) con capacidad para contratar.",
        ],
      },
      {
        title: "3. Ofertas de pago y precios",
        paragraphs: [
          "Las funciones avanzadas están disponibles mediante una suscripción única, a elegir: 12,99 € al mes, o 142,89 € al año. El contenido y el precio de la suscripción se muestran en la página de ofertas en el momento del pedido.",
          `Los precios se indican en euros con todos los impuestos incluidos (IVA francés del ${P.vatRate}). Tras cada pago se pone a disposición una factura.`,
          "El editor puede modificar sus precios; todo cambio se notifica al menos 30 días antes del siguiente vencimiento y el miembro puede cancelar antes de su aplicación.",
        ],
      },
      {
        title: "4. Pedido y pago",
        paragraphs: [
          `El pago se realiza con tarjeta a través del proveedor ${HOSTS.stripe.name}. El editor nunca tiene acceso a los números de tarjeta.`,
          "El contrato se perfecciona cuando el proveedor confirma el pago. El acceso a las funciones de pago se abre en cuanto se recibe esa confirmación.",
        ],
      },
      {
        title: "5. Duración, renovación y cancelación",
        paragraphs: [
          "La suscripción se contrata por el periodo elegido (un mes o un año) y se renueva automáticamente por el mismo periodo, salvo cancelación.",
          "Para la suscripción anual, el editor informa al miembro, mediante un correo específico enviado como pronto tres meses y como tarde un mes antes del vencimiento, de la posibilidad de no renovar el contrato (artículo L215-1 del Código de Consumo francés). En su defecto, el miembro puede cancelar gratuitamente en cualquier momento a partir de la renovación; en ese caso se le reembolsan los importes abonados por el periodo posterior a la cancelación.",
          "El miembro puede cancelar en cualquier momento, sin coste, desde «Cancelar o gestionar mi suscripción» en su espacio Cuenta. La cancelación surte efecto al final del periodo en curso; el acceso de pago se mantiene hasta esa fecha y se conserva el acceso gratuito a la formación. Un correo confirma la cancelación y la fecha en que surte efecto (artículo L215-1-1 del Código de Consumo francés).",
        ],
      },
      {
        title: "6. Derecho de desistimiento",
        paragraphs: [
          "El miembro consumidor dispone de 14 días desde la suscripción para desistir, sin indicar el motivo (artículos L221-18 y siguientes del Código de Consumo francés).",
          `Para ejercerlo, basta con enviar una declaración clara a ${P.email} (por ejemplo: «Desisto de mi suscripción a Aurevia Horizon contratada el [fecha]»). El editor reembolsa la totalidad de los importes abonados en un plazo máximo de 14 días desde su recepción, por el mismo medio de pago.`,
          "El miembro también puede utilizar el modelo de formulario siguiente, sin que sea obligatorio.",
          "Cuando las suscripciones en línea estén abiertas, también podrá utilizar «Desistir del contrato aquí» en el pie de página y en estas condiciones, o acceder directamente a /retractation. Tras confirmar la declaración en línea, el editor envía un acuse en soporte duradero con su contenido, fecha y hora de presentación.",
          withdrawalFormEs,
        ],
      },
      {
        title: "7. Garantía legal de conformidad",
        paragraphs: [
          "El miembro consumidor se beneficia de la garantía legal de conformidad de los contenidos y servicios digitales (artículos L224-25-1 y siguientes del Código de Consumo francés). En caso de defecto, puede solicitar la puesta en conformidad del servicio o, en su defecto, una reducción del precio o la resolución del contrato.",
        ],
      },
      {
        title: "8. Responsabilidad",
        paragraphs: [
          "La información, los cursos y los datos de mercado se facilitan a título indicativo. Pueden estar incompletos o desfasados y siempre están fechados. No se garantiza ninguna rentabilidad pasada ni futura.",
          "El editor emplea medios razonables para mantener el servicio disponible y seguro, sin poder garantizar una disponibilidad ininterrumpida. El editor no responde de las decisiones de inversión tomadas por el miembro.",
          "El miembro se compromete a no hacer un uso indebido del servicio (acceso no autorizado, extracción masiva, contenidos ilícitos). En caso de incumplimiento grave, el editor puede suspender la cuenta previa notificación.",
        ],
      },
      {
        title: "9. Datos personales",
        paragraphs: ["El tratamiento de los datos personales se describe en la política de privacidad, que forma parte de estas condiciones."],
      },
      {
        title: "10. Reclamaciones y mediación",
        paragraphs: [
          `Cualquier reclamación puede enviarse a ${P.email}. El editor procura responder en un plazo de 15 días.`,
          `A falta de solución amistosa, el miembro consumidor puede acudir gratuitamente al mediador de consumo: ${mediatorEs}`,
        ],
      },
      {
        title: "11. Ley aplicable",
        paragraphs: [
          "Estas condiciones se rigen por el derecho francés. El consumidor conserva el beneficio de las disposiciones imperativas de la ley de su país de residencia. En caso de litigio, el consumidor puede acudir al tribunal del lugar donde residía al celebrar el contrato o donde se produjo el hecho dañoso.",
          "En caso de discrepancia entre versiones lingüísticas, prevalece la versión francesa.",
        ],
      },
    ],
  },

  privacy: {
    title: "Política de privacidad",
    intro: "Esta política explica qué datos personales trata Aurevia Horizon, con qué fin, durante cuánto tiempo y cómo ejercer sus derechos (Reglamento (UE) 2016/679 «RGPD» y ley francesa de protección de datos).",
    sections: [
      {
        title: "Responsable del tratamiento",
        paragraphs: [`${P.legalName}, ${P.status.es}, ${P.address} — ${P.email}.`],
      },
      {
        title: "Datos tratados",
        paragraphs: [
          "Cuenta: dirección de correo, idioma elegido, rol, plan y fechas de suscripción.",
          "Contenidos introducidos por el miembro: líneas del diario de inversión declarativo y sus revisiones, preferencias de alertas, progreso en los cursos.",
          "Aprendizaje: respuestas al cuestionario inicial (punto de partida, nivel percibido), resultados de los cuestionarios, inscripción y progreso en el programa intensivo.",
          "Guía pedagógica (cuando está disponible): las preguntas planteadas y las respuestas generadas. Le rogamos que no introduzca información sensible (salud, datos bancarios, etc.).",
          "Resumen del diario por la guía: a petición del miembro, los importes declarados se calculan en la aplicación por cuenta y divisa, sin tesis personales ni criterios de revisión. No se envían al proveedor de IA resúmenes ni historial de conversación.",
          "Pago: identificadores de cliente y de suscripción asignados por el proveedor de pagos, estado de los pagos. Los datos de tarjeta los trata únicamente ese proveedor.",
          "Desistimiento: nombre, apellidos, contactos electrónicos indicados, detalles del contrato facilitados, declaración, fecha y hora de presentación, estado del acuse y revisión por el editor. No se requieren datos bancarios ni motivo.",
          "Datos técnicos: registros de acceso y de seguridad (incluida la dirección IP), contadores antiabuso, historial de envío de correos.",
          "El servicio no solicita ningún dato sobre sus cuentas bancarias o de valores reales.",
        ],
      },
      {
        title: "Finalidades y bases jurídicas",
        paragraphs: [
          "Prestar el servicio, gestionar la cuenta y la suscripción, enviar los correos de acceso y las alertas elegidas: ejecución del contrato.",
          "Responder a las preguntas planteadas a la guía pedagógica, incluido el resumen factual del diario: ejecución del contrato (función utilizada a petición del miembro).",
          "Facturación, contabilidad y tramitación del ejercicio del derecho de desistimiento: obligaciones legales.",
          "Seguridad, prevención de abusos y trazabilidad de las acciones de administración: interés legítimo del editor.",
          "Ningún dato se vende ni se utiliza para publicidad dirigida o para decisiones automatizadas con efectos jurídicos.",
        ],
      },
      {
        title: "Plazos de conservación",
        paragraphs: [
          "Datos de la cuenta y contenidos: mientras exista la cuenta; después se suprimen en un plazo de 3 meses tras su cierre.",
          "Puede suprimir definitivamente las líneas de su diario en cualquier momento desde su espacio.",
          "Conversaciones con la guía pedagógica: 30 días; después se suprimen automáticamente. Los metadatos de consumo sin contenido (identificador de cuenta, fecha, estado) se conservan 48 horas para los cupos, separados del historial borrable.",
          `Registros técnicos (eventos de pago procesados, historial de alertas): ${LOGS} días.`,
          "Declaraciones de desistimiento y acuses: durante la tramitación de la solicitud, y después según los plazos legales aplicables de prueba y prescripción.",
          "Documentos contables y facturas: 10 años (artículo L123-22 del Código de Comercio francés).",
        ],
      },
      {
        title: "Destinatarios y encargados del tratamiento",
        paragraphs: [
          "Solo el editor y los siguientes proveedores técnicos acceden a los datos, dentro de los límites de sus funciones:",
          `Alojamiento de la aplicación: ${host(HOSTS.vercel)}.`,
          `Base de datos y autenticación (almacenamiento en París): ${host(HOSTS.supabase)}.`,
          `Pago: ${host(HOSTS.stripe)}.`,
          `Envío de correos: ${host(HOSTS.resend)}.`,
          `Limitación de frecuencia (antiabuso): ${host(HOSTS.upstash)}.`,
          `Enrutamiento de IA opcional (solo cuando está activado): pasarela de ${HOSTS.vercel.name} y modelo de ${host(HOSTS.anthropic)}. Una pregunta general puede enviarse para seleccionar contenidos educativos. No se añade el resumen del diario, el perfil, el historial, el correo ni el nombre de la cuenta. No introduzca datos personales en las preguntas.`,
        ],
      },
      {
        title: "Transferencias fuera de la Unión Europea",
        paragraphs: [
          "Algunos proveedores están establecidos fuera de la Unión Europea (Estados Unidos, Singapur). Estas transferencias se amparan en el Marco de Privacidad de Datos UE–EE. UU. cuando el proveedor está certificado o, en su defecto, en las cláusulas contractuales tipo de la Comisión Europea.",
        ],
      },
      {
        title: "Cookies",
        paragraphs: [
          "El servicio solo utiliza cookies estrictamente necesarias: mantener la sesión iniciada y recordar el idioma elegido. Están exentas de consentimiento. No se instalan cookies publicitarias ni de medición de audiencia de terceros.",
        ],
      },
      {
        title: "Sus derechos",
        paragraphs: [
          "Dispone de los derechos de acceso, rectificación, supresión, limitación, portabilidad y oposición, así como del derecho a dar instrucciones sobre el destino de sus datos tras su fallecimiento.",
          `Para ejercerlos, o para solicitar el cierre de su cuenta, escriba a ${P.email}. Recibirá una respuesta en el plazo de un mes.`,
          "Puede presentar una reclamación ante la autoridad francesa de protección de datos, la CNIL (www.cnil.fr), o ante la autoridad de su país.",
        ],
      },
      {
        title: "Seguridad",
        paragraphs: [
          "Los accesos se controlan en el servidor y en la base de datos (seguridad a nivel de fila), las comunicaciones están cifradas (HTTPS) y las claves técnicas nunca se exponen en el navegador.",
        ],
      },
    ],
  },
};

const DOCS: Record<Locale, Record<LegalDocId, LegalDoc>> = { fr, en, es };

export function getLegalDoc(locale: Locale, id: LegalDocId): LegalDoc {
  return DOCS[locale][id];
}
