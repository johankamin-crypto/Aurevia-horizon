/**
 * Réglages de l'agent pédagogique.
 * Le quota quotidien et le plafond global font foi EN BASE (agent_reserve_message,
 * migration 011) ; les valeurs ci-dessous ne servent qu'à l'affichage et aux appels.
 */
export const AGENT_MODEL = "anthropic/claude-haiku-5.5";
export const AGENT_DAILY_LIMIT = 10;
export const AGENT_MAX_QUESTION_CHARS = 1000;
/** Nombre de messages précédents envoyés à l'IA pour garder le fil (questions + réponses). */
export const AGENT_HISTORY_MESSAGES = 10;
export const AGENT_MAX_OUTPUT_TOKENS = 700;
export const AGENT_TIMEOUT_MS = 30_000;
/** Historique affiché et conservé. */
export const AGENT_RETENTION_DAYS = 30;
