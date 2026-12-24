/**
 * Règles des e-mails contractuels liés à l'abonnement — module PUR (testé).
 *  - Rappel de reconduction (Code de la consommation, art. L215-1) : abonnement
 *    ANNUEL uniquement, e-mail dédié envoyé au plus tôt 3 mois et au plus tard
 *    1 mois avant l'échéance. Fenêtre retenue : 32 à 85 jours, avec marge des
 *    deux côtés (un passage quotidien suffit, la clé de dédoublonnage garantit
 *    un seul envoi par échéance).
 *  - Confirmation de résiliation (art. L215-1-1) : envoyée dès que Stripe
 *    enregistre une demande de résiliation (fin de période ou immédiate).
 */

export const RENEWAL_REMINDER_WINDOW_DAYS = { min: 32, max: 85 } as const;

const DAY_S = 86_400;

/** Bornes (en secondes Unix) de la fenêtre d'envoi du rappel, pour la recherche Stripe. */
export function renewalReminderRange(nowMs: number): { gte: number; lte: number } {
  const now = Math.floor(nowMs / 1000);
  return { gte: now + RENEWAL_REMINDER_WINDOW_DAYS.min * DAY_S, lte: now + RENEWAL_REMINDER_WINDOW_DAYS.max * DAY_S };
}

export interface RenewalCandidate {
  status: string;
  cancel_at_period_end: boolean;
  cancel_at: number | null;
  interval: string | null | undefined;
  periodEnd: number | null | undefined;
}

/** Le rappel est-il dû maintenant pour cet abonnement ? */
export function renewalReminderDue(s: RenewalCandidate, nowMs: number): boolean {
  if (s.status !== "active" && s.status !== "trialing" && s.status !== "past_due") return false;
  if (s.interval !== "year") return false;
  if (s.cancel_at_period_end || s.cancel_at) return false; // déjà résilié : rien à reconduire
  if (!s.periodEnd) return false;
  const { gte, lte } = renewalReminderRange(nowMs);
  return s.periodEnd >= gte && s.periodEnd <= lte;
}

export interface CancellationCandidate {
  status: string;
  cancel_at_period_end: boolean;
  cancel_at: number | null;
  canceled_at: number | null;
  ended_at: number | null;
  periodEnd?: number | null;
}

/**
 * Date de la demande et date d'effet d'une résiliation, ou null si l'abonnement
 * n'est pas résilié (ou si la résiliation a été annulée par le membre).
 */
export function cancellationInfo(s: CancellationCandidate): { requestedAt: number; effectiveAt: number } | null {
  const cancelled = s.status === "canceled" || s.cancel_at_period_end || s.cancel_at !== null;
  if (!cancelled || !s.canceled_at) return null;
  const effectiveAt = s.status === "canceled" ? (s.ended_at ?? s.canceled_at) : (s.cancel_at ?? s.periodEnd ?? s.canceled_at);
  return { requestedAt: s.canceled_at, effectiveAt };
}

/** Date AAAA-MM-JJ d'un instant Unix (secondes) dans le fuseau du membre (repli Europe/Paris). */
export function isoDateIn(seconds: number, timeZone: string | null | undefined): string {
  const date = new Date(seconds * 1000);
  try {
    return new Intl.DateTimeFormat("en-CA", { timeZone: timeZone || "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
  } catch {
    return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
  }
}

/**
 * Veille d'une date AAAA-MM-JJ (calendrier, sans fuseau). Sert de DATE LIMITE dans le
 * rappel : Stripe renouvelle à l'heure exacte de la souscription, le jour de l'échéance ;
 * une résiliation faite l'après-midi de ce jour-là pourrait arriver trop tard.
 */
export function previousDay(isoDate: string): string {
  const y = Number(isoDate.slice(0, 4));
  const m = Number(isoDate.slice(5, 7));
  const d = Number(isoDate.slice(8, 10));
  return new Date(Date.UTC(y, m - 1, d - 1)).toISOString().slice(0, 10);
}

/** Prix affiché (montant Stripe en centimes), ex. « 142,89 € » en français. */
export function formatPrice(cents: number, currency: string, locale: string): string {
  const tag = locale === "en" ? "en-IE" : locale === "es" ? "es-ES" : "fr-FR";
  return new Intl.NumberFormat(tag, { style: "currency", currency: currency.toUpperCase() }).format(cents / 100);
}
