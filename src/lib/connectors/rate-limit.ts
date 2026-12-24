import "server-only";
import { headers } from "next/headers";
import { getRedis } from "./redis";
import { captureError } from "./monitoring";
import { fixedWindowRateLimit, type CounterStore } from "./resilience";

/**
 * Rate limiting à fenêtre fixe (INCR + EXPIRE NX) sur Redis partagé.
 * Politique en cas de panne Redis : « fail-open » journalisé (disponibilité),
 * les garde-fous SQL (ex. 10 signalements/heure) restent actifs.
 */

export const LIMITS = {
  // Par adresse e-mail : 5 essais / 10 min (anti-force brute sur un compte)
  login: { limit: 5, windowSeconds: 600 },
  // Par adresse IP : plus large, car des milliers de mobiles partagent parfois la même IP
  // publique (opérateurs, entreprises, wifi public) lors d'un afflux soudain
  loginIp: { limit: 30, windowSeconds: 600 },
  report: { limit: 5, windowSeconds: 3600 },
  journalWrite: { limit: 30, windowSeconds: 60 },
  billing: { limit: 10, windowSeconds: 600 },
  quiz: { limit: 30, windowSeconds: 600 }, // Brique 3
  // Les clics « se désabonner » des messageries arrivent depuis quelques IP partagées (Gmail, Outlook)
  unsubscribe: { limit: 120, windowSeconds: 60 },
  // Recherche texte du catalogue (non mise en cache)
  search: { limit: 60, windowSeconds: 60 },
  // Agent pédagogique : rafale courte (le quota quotidien fait foi en base, migration 011)
  agent: { limit: 4, windowSeconds: 60 },
} as const;

export type LimitName = keyof typeof LIMITS;

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

/** Compteur partagé : INCR + EXPIRE NX en un seul aller-retour (pipeline Upstash, atomique par commande). */
const redisCounter: CounterStore = {
  async incrWithExpiry(key, ttlSeconds) {
    const [count] = await getRedis().pipeline<[number, number]>([
      ["INCR", key],
      ["EXPIRE", key, ttlSeconds, "NX"],
    ]);
    return count;
  },
};

export async function rateLimit(name: LimitName, identifier: string): Promise<RateLimitResult> {
  const decision = await fixedWindowRateLimit(redisCounter, name, identifier, LIMITS[name], Date.now(), (error) =>
    captureError(error, { where: "rateLimit", name }),
  );
  return { allowed: decision.allowed, remaining: decision.remaining, retryAfterSeconds: decision.retryAfterSeconds };
}

/** IP client (en-têtes posés par la plateforme Vercel). */
export async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
}
