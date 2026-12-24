import "server-only";
import { headers } from "next/headers";
import { getRedis } from "./redis";
import { captureError } from "./monitoring";

/**
 * Rate limiting à fenêtre fixe (INCR + EXPIRE NX) sur Redis partagé.
 * Politique en cas de panne Redis : « fail-open » journalisé (disponibilité),
 * les garde-fous SQL (ex. 10 signalements/heure) restent actifs.
 */

export const LIMITS = {
  login: { limit: 5, windowSeconds: 600 },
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

export async function rateLimit(name: LimitName, identifier: string): Promise<RateLimitResult> {
  const { limit, windowSeconds } = LIMITS[name];
  const window = Math.floor(Date.now() / 1000 / windowSeconds);
  const key = `ah:rl:${name}:${identifier}:${window}`;
  const retryAfterSeconds = (window + 1) * windowSeconds - Math.floor(Date.now() / 1000);

  try {
    const [count] = await getRedis().pipeline<[number, number]>([
      ["INCR", key],
      ["EXPIRE", key, windowSeconds, "NX"],
    ]);
    return { allowed: count <= limit, remaining: Math.max(0, limit - count), retryAfterSeconds };
  } catch (error) {
    captureError(error, { where: "rateLimit", name });
    return { allowed: true, remaining: limit, retryAfterSeconds: 0 };
  }
}

/** IP client (en-têtes posés par la plateforme Vercel). */
export async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
}
