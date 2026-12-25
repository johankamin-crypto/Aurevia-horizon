import "server-only";
import { optionalServerEnv } from "@/lib/env.server";

/**
 * Interrupteur des fonctions d'IA (guide pédagogique, robot immobilier).
 * Elles restent en « Bientôt disponible » tant que AI_FEATURES_ENABLED ne vaut pas « true »
 * dans Vercel : à activer seulement une fois le crédit AI Gateway acheté (voir docs/lancement.md).
 */
export function aiFeaturesEnabled(): boolean {
  return optionalServerEnv("AI_FEATURES_ENABLED") === "true";
}

/** Le robot externe consomme du crédit et requiert une activation distincte. */
export function realEstateScanEnabled(): boolean {
  return aiFeaturesEnabled() && optionalServerEnv("AI_REAL_ESTATE_SCAN_ENABLED") === "true";
}
