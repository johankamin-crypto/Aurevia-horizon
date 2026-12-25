import type { Locale } from "../i18n/config.ts";

export const WITHDRAWAL_PATH = "/retractation";
export const WITHDRAWAL_LABEL = { fr: "Renoncer au contrat ici", en: "Withdraw from your contract here", es: "Desistir del contrato aquí" } as const;

export const COPY = {
  fr: {
    title: WITHDRAWAL_LABEL.fr, intro: "Déclarez votre décision de vous rétracter d'un abonnement Aurevia Horizon. Aucun motif n'est requis. Ce formulaire est distinct de la résiliation du renouvellement.",
    unavailable: "Le formulaire en ligne n'est pas disponible actuellement. Vous pouvez exercer votre droit par une déclaration claire envoyée par e-mail ou courrier sans attendre.",
    given: "Prénom", family: "Nom", account: "E-mail utilisé pour l'abonnement", receipt: "E-mail de réception de l'accusé (facultatif si identique)", plan: "Offre", unknown: "Je ne sais pas", monthly: "Mensuelle", yearly: "Annuelle", date: "Date de souscription (si connue)", reference: "Référence de facture ou de contrat (si connue)",
    note: "Indiquez les références connues pour identifier le contrat. N'inscrivez aucune donnée bancaire, carte ou mot de passe.", statement: "Je notifie ma décision de me rétracter du contrat identifié ci-dessus.", confirm: "Confirmer la rétractation", prepare: "Vérifier ma déclaration", modify: "Modifier", pending: "Déclaration enregistrée. Conservez l'accusé ci-dessous. L'e-mail n'est pas encore confirmé ; nous traiterons la demande.", sent: "Déclaration enregistrée ; l'envoi de l'accusé de réception par e-mail a été accepté par le prestataire.", failure: "La déclaration n'a pas pu être enregistrée. Rien n'est confirmé ; réessayez ou envoyez votre déclaration par e-mail sans attendre.", invalid: "Vérifiez les données saisies.", limit: "Le formulaire ne peut pas traiter cette demande actuellement. Envoyez votre déclaration par e-mail sans attendre.", titleReceipt: "Accusé de réception — rétractation Aurevia Horizon", submitted: "Date et heure de remise (UTC)", id: "Référence de réception", download: "Télécharger mon accusé (.txt)", proof: "Cet accusé atteste uniquement de la réception ; l'éditeur vérifiera le contrat et traitera la rétractation et le remboursement applicable. Ne transmettez aucun renseignement bancaire.",
    delivery: "Moyen choisi pour l'accusé : e-mail", other: "Vous pouvez aussi notifier votre décision par e-mail ou courrier :",
  },
  en: {
    title: WITHDRAWAL_LABEL.en, intro: "Declare your decision to withdraw from an Aurevia Horizon subscription. No reason is required. This is separate from cancelling renewal.",
    unavailable: "Online submission is not currently available. You may exercise your right by sending a clear declaration by email or post without delay.",
    given: "First name", family: "Last name", account: "Subscription email", receipt: "Receipt email (optional if unchanged)", plan: "Plan", unknown: "I do not know", monthly: "Monthly", yearly: "Annual", date: "Subscription date (if known)", reference: "Invoice or contract reference (if known)",
    note: "Provide known references to identify the contract. Do not enter bank details, card information or passwords.", statement: "I hereby notify my decision to withdraw from the contract identified above.", confirm: "Confirm withdrawal", prepare: "Review my declaration", modify: "Edit", pending: "Declaration recorded. Keep the receipt below. Email delivery is not yet confirmed; we will process your request.", sent: "Declaration recorded; the email provider has accepted the receipt for delivery.", failure: "Your declaration could not be recorded. Nothing has been confirmed; retry or send your declaration by email without delay.", invalid: "Please check your information.", limit: "The form cannot process this request currently. Send your declaration by email without delay.", titleReceipt: "Acknowledgement of receipt — Aurevia Horizon withdrawal", submitted: "Submission date and time (UTC)", id: "Receipt reference", download: "Download my receipt (.txt)", proof: "This receipt acknowledges submission only; the publisher will verify the contract and handle withdrawal and any applicable refund. Do not share bank information.",
    delivery: "Selected receipt method: email", other: "You may also notify your decision by email or post:",
  },
  es: {
    title: WITHDRAWAL_LABEL.es, intro: "Declare su decisión de desistir de una suscripción a Aurevia Horizon. No se exige ningún motivo. Este formulario es distinto de cancelar la renovación.",
    unavailable: "El formulario en línea no está disponible actualmente. Puede ejercer su derecho enviando una declaración clara por correo electrónico o postal sin demora.",
    given: "Nombre", family: "Apellidos", account: "Correo electrónico de la suscripción", receipt: "Correo del acuse (opcional si es el mismo)", plan: "Plan", unknown: "No lo sé", monthly: "Mensual", yearly: "Anual", date: "Fecha de suscripción (si se conoce)", reference: "Referencia de factura o contrato (si se conoce)",
    note: "Indique las referencias conocidas para identificar el contrato. No introduzca datos bancarios, tarjetas ni contraseñas.", statement: "Por la presente notifico mi decisión de desistir del contrato identificado arriba.", confirm: "Confirmar el desistimiento", prepare: "Revisar mi declaración", modify: "Modificar", pending: "Declaración registrada. Conserve el acuse siguiente. El envío del correo aún no está confirmado; tramitaremos la solicitud.", sent: "Declaración registrada; el proveedor de correo ha aceptado el envío del acuse.", failure: "No se pudo registrar la declaración. No se ha confirmado nada; vuelva a intentarlo o envíe su declaración por correo electrónico sin demora.", invalid: "Compruebe los datos.", limit: "El formulario no puede tramitar esta solicitud actualmente. Envíe su declaración por correo electrónico sin demora.", titleReceipt: "Acuse de recibo — desistimiento de Aurevia Horizon", submitted: "Fecha y hora de presentación (UTC)", id: "Referencia del acuse", download: "Descargar mi acuse (.txt)", proof: "Este acuse acredita únicamente la presentación; el editor verificará el contrato y tramitará el desistimiento y el reembolso aplicable. No comparta datos bancarios.",
    delivery: "Medio elegido para el acuse: correo electrónico", other: "También puede notificar su decisión por correo electrónico o postal:",
  },
} as const;

export type WithdrawalFields = {
  givenName: string; familyName: string; accountEmail: string; receiptEmail: string;
  plan: "unknown" | "monthly" | "yearly"; contractDate: string; contractReference: string;
};

const name = /^[\p{L}\p{M}][\p{L}\p{M} .’'\-]{0,99}$/u;
const reference = /^[\p{L}\p{N}][\p{L}\p{M}\p{N}_. -]{0,99}$/u;
const email = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function parseWithdrawal(input: Record<string, unknown>, now = new Date()): (WithdrawalFields & { requestId: string }) | null {
  const clean = (key: string) => typeof input[key] === "string" ? (input[key] as string).normalize("NFC").trim() : "";
  const requestId = clean("requestId"), givenName = clean("givenName"), familyName = clean("familyName");
  const accountEmail = clean("accountEmail").toLowerCase(), receiptEmail = clean("receiptEmail").toLowerCase() || accountEmail;
  const plan = clean("plan"), contractDate = clean("contractDate"), contractReference = clean("contractReference");
  if (!UUID.test(requestId) || !name.test(givenName) || !name.test(familyName)) return null;
  if (accountEmail.length > 254 || receiptEmail.length > 254 || !email.test(accountEmail) || !email.test(receiptEmail)) return null;
  if (plan !== "unknown" && plan !== "monthly" && plan !== "yearly") return null;
  if (contractDate) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(contractDate)) return null;
    const d = new Date(contractDate + "T00:00:00Z");
    if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== contractDate || d > now) return null;
  }
  if (contractReference && !reference.test(contractReference)) return null;
  // No automatic deadline check: the trader must assess the applicable period (including extensions).
  return { requestId, givenName, familyName, accountEmail, receiptEmail, plan, contractDate, contractReference };
}

export interface WithdrawalReceipt { id: string; submittedAt: string; declaration: string; }

export function declarationText(fields: WithdrawalFields, locale: Locale): string {
  const c = COPY[locale];
  return [
    c.statement, `${c.given}: ${fields.givenName}`, `${c.family}: ${fields.familyName}`,
    `${c.account}: ${fields.accountEmail}`, `${c.receipt}: ${fields.receiptEmail}`,
    `${c.plan}: ${c[fields.plan]}`, `${c.date}: ${fields.contractDate || "—"}`, `${c.reference}: ${fields.contractReference || "—"}`,
    c.delivery,
  ].join("\n");
}

export function receiptText(receipt: WithdrawalReceipt, locale: Locale): string {
  const c = COPY[locale];
  return [c.titleReceipt, `${c.id}: ${receipt.id}`, `${c.submitted}: ${receipt.submittedAt}`, "", receipt.declaration, "", c.proof].join("\n");
}

export function receiptEmail(receipt: WithdrawalReceipt, locale: Locale) {
  const text = receiptText(receipt, locale);
  const esc = (s: string) => s.replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch] ?? ch));
  return { subject: COPY[locale].titleReceipt, text, html: `<pre style="font:inherit;white-space:pre-wrap">${esc(text)}</pre>` };
}
