/**
 * Réglages de l'agent pédagogique.
 * Le quota quotidien et le plafond global font foi EN BASE (agent_reserve_message_v3,
 * migration GARBA : 3 questions par 24 h glissantes en gratuit, 15 pour les abonnés) ; les valeurs
 * ci-dessous ne servent qu'à l'affichage et aux appels.
 */
import { hasPaidAccess, type EntitlementProfile } from "../auth/entitlements.ts";

export const AGENT_MODEL = "anthropic/claude-haiku-5.5";
export const AGENT_DAILY_LIMITS = { free: 3, paid: 15 } as const;

/** Limite quotidienne affichée au membre (miroir de agent_reserve_message_v3). */
export function agentDailyLimit(profile: EntitlementProfile): number {
  return hasPaidAccess(profile) ? AGENT_DAILY_LIMITS.paid : AGENT_DAILY_LIMITS.free;
}
export const AGENT_MAX_QUESTION_CHARS = 1000;
/** Nombre de messages précédents envoyés à l'IA pour garder le fil (questions + réponses). */
export const AGENT_HISTORY_MESSAGES = 10;
export const AGENT_MAX_OUTPUT_TOKENS = 700;
export const AGENT_TIMEOUT_MS = 30_000;
/** Historique affiché et conservé. */
export const AGENT_RETENTION_DAYS = 30;
