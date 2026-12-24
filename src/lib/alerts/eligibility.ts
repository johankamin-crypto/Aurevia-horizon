/**
 * Décision avant envoi d'une alerte déjà en file — module PUR.
 * Ordre : adresse absente > adresse supprimée > plan > désabonnement.
 *
 * Plan : un compte repassé en free entre la planification et l'envoi ne reçoit
 * plus d'alerte payante (annulée, motif « plan_free »). L'e-mail de bienvenue
 * de l'onboarding n'est pas une alerte payante : il reste envoyé.
 */
export interface GateRow {
  email: string | null;
  event_type: string;
  opted_out: boolean;
  suppressed: boolean;
  entitled: boolean | null | undefined;
}

export type GateOutcome = { outcome: "suppressed" | "cancelled"; error?: string } | null;

/**
 * Messages qui ne sont pas des alertes payantes : envoyés quel que soit le plan
 * et même si le membre a coupé les e-mails d'alerte (bienvenue, et e-mails
 * contractuels de l'abonnement exigés par les articles L215-1 et L215-1-1).
 * Une adresse supprimée (rebond, plainte) reste toujours bloquée.
 */
export const FREE_EVENT_TYPES: readonly string[] = ["onboarding_welcome", "renewal_reminder", "cancellation_confirmation"];

export function alertGate(row: GateRow): GateOutcome {
  if (!row.email) return { outcome: "suppressed", error: "no_email" };
  if (row.suppressed) return { outcome: "suppressed" };
  const isFree = FREE_EVENT_TYPES.includes(row.event_type);
  // entitled absent (ancienne fonction SQL) => prudence : pas d'envoi payant
  if (!isFree && row.entitled !== true) return { outcome: "cancelled", error: "plan_free" };
  if (row.opted_out && !isFree) return { outcome: "suppressed" };
  return null;
}
