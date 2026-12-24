/**
 * Briques de résilience sous forte concurrence — module PUR (sans Next, sans réseau), testé.
 *
 *   - fixedWindowRateLimit : limitation à fenêtre fixe sur un compteur atomique partagé
 *     (INCR + EXPIRE NX). Panne du stockage => « fail-open » signalé (disponibilité) :
 *     les garde-fous en base (quotas SQL, RLS) restent actifs.
 *   - singleFlight : un seul chargement concurrent par clé (anti-stampede), même si des
 *     centaines de requêtes arrivent en même temps sur une instance.
 *   - withTimeout : fetch borné dans le temps (échec rapide plutôt qu'une fonction bloquée
 *     jusqu'à la durée maximale de la plateforme), en respectant le signal de l'appelant.
 *   - settle : section facultative d'une page — en cas d'échec, valeur de repli + signalement,
 *     au lieu de faire tomber toute la page.
 *   - isTransientAuthError : panne réseau du service d'authentification (≠ absence de session).
 * Aucun import Node : utilisable aussi par le proxy.
 */
// ------------------------------------------------------------------ limitation de débit
export interface CounterStore {
  /** Exécute INCR puis EXPIRE NX de façon atomique côté stockage ; renvoie la valeur après INCR. */
  incrWithExpiry(key: string, ttlSeconds: number): Promise<number>;
}

export interface WindowConfig {
  limit: number;
  windowSeconds: number;
}

export interface RateDecision {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
  /** Vrai si le stockage n'a pas répondu (décision « fail-open »). */
  degraded: boolean;
}

export function windowKey(name: string, identifier: string, windowSeconds: number, nowMs: number): { key: string; retryAfterSeconds: number } {
  const nowSec = Math.floor(nowMs / 1000);
  const window = Math.floor(nowSec / windowSeconds);
  return { key: `ah:rl:${name}:${identifier}:${window}`, retryAfterSeconds: (window + 1) * windowSeconds - nowSec };
}

export async function fixedWindowRateLimit(
  store: CounterStore,
  name: string,
  identifier: string,
  cfg: WindowConfig,
  nowMs: number = Date.now(),
  onError?: (error: unknown) => void,
): Promise<RateDecision> {
  const { key, retryAfterSeconds } = windowKey(name, identifier, cfg.windowSeconds, nowMs);
  try {
    const count = await store.incrWithExpiry(key, cfg.windowSeconds);
    return { allowed: count <= cfg.limit, remaining: Math.max(0, cfg.limit - count), retryAfterSeconds, degraded: false };
  } catch (error) {
    onError?.(error);
    return { allowed: true, remaining: cfg.limit, retryAfterSeconds: 0, degraded: true };
  }
}

// ------------------------------------------------------------------ anti-stampede
export function createSingleFlight() {
  const inflight = new Map<string, Promise<unknown>>();
  return function singleFlight<T>(key: string, loader: () => Promise<T>): Promise<T> {
    const pending = inflight.get(key) as Promise<T> | undefined;
    if (pending) return pending;
    const promise = (async () => {
      try {
        return await loader();
      } finally {
        inflight.delete(key);
      }
    })();
    inflight.set(key, promise);
    return promise;
  };
}

// ------------------------------------------------------------------ délais bornés
export class FetchTimeoutError extends Error {
  readonly ms: number;
  constructor(ms: number) {
    super(`Délai dépassé (${ms} ms)`);
    this.name = "FetchTimeoutError";
    this.ms = ms;
  }
}

type FetchLike = (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;

/** fetch borné à `ms` millisecondes ; le signal éventuel de l'appelant reste respecté. */
export function withTimeout(ms: number, fetchImpl: FetchLike = fetch): FetchLike {
  return async (input, init = {}) => {
    const timeout = AbortSignal.timeout(ms);
    const signal = init.signal ? AbortSignal.any([init.signal, timeout]) : timeout;
    try {
      return await fetchImpl(input, { ...init, signal });
    } catch (error) {
      if (timeout.aborted && !init.signal?.aborted) throw new FetchTimeoutError(ms);
      throw error;
    }
  };
}

// ------------------------------------------------------------------ sections facultatives
export async function settle<T>(loader: () => Promise<T>, fallback: T, onError?: (error: unknown) => void): Promise<{ value: T; failed: boolean }> {
  try {
    return { value: await loader(), failed: false };
  } catch (error) {
    onError?.(error);
    return { value: fallback, failed: true };
  }
}

// ------------------------------------------------------------------ authentification dégradée
/** Erreur réseau ou serveur d'authentification (et non « pas de session ») : ne pas déconnecter le membre. */
export function isTransientAuthError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const e = error as { name?: string; status?: number };
  return e.name === "AuthRetryableFetchError" || e.name === "FetchTimeoutError" || (typeof e.status === "number" && (e.status === 0 || e.status >= 500));
}
