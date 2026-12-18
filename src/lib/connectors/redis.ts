import "server-only";
import { isProduction, optionalServerEnv } from "@/lib/env.server";
import { captureWarning } from "./monitoring";

/**
 * Client Upstash Redis minimal via l'API REST (aucune dépendance, compatible edge).
 * Sans configuration : stockage mémoire LOCAL au processus (dev uniquement —
 * en production serverless il n'est PAS partagé entre instances).
 */

type Command = (string | number)[];

interface RedisLike {
  readonly kind: "upstash" | "memory";
  exec<T = unknown>(command: Command): Promise<T>;
  pipeline<T extends unknown[] = unknown[]>(commands: Command[]): Promise<T>;
}

class UpstashRest implements RedisLike {
  readonly kind = "upstash" as const;
  constructor(private readonly url: string, private readonly token: string) {}

  private async post(path: string, body: unknown): Promise<unknown> {
    const res = await fetch(`${this.url}${path}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${this.token}`, "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(2000),
    });
    if (!res.ok) throw new Error(`Upstash HTTP ${res.status}`);
    return res.json();
  }

  async exec<T>(command: Command): Promise<T> {
    const json = (await this.post("", command)) as { result?: T; error?: string };
    if (json.error) throw new Error(`Upstash: ${json.error}`);
    return json.result as T;
  }

  async pipeline<T extends unknown[]>(commands: Command[]): Promise<T> {
    const json = (await this.post("/pipeline", commands)) as Array<{ result?: unknown; error?: string }>;
    const firstError = json.find((r) => r.error);
    if (firstError) throw new Error(`Upstash: ${firstError.error}`);
    return json.map((r) => r.result) as T;
  }
}

/** Implémentation mémoire : uniquement GET / SET EX / INCR / EXPIRE / DEL / SADD / SISMEMBER. */
class MemoryRedis implements RedisLike {
  readonly kind = "memory" as const;
  private store = new Map<string, { value: string | Set<string>; expiresAt: number | null }>();

  private live(key: string) {
    const e = this.store.get(key);
    if (!e) return undefined;
    if (e.expiresAt !== null && e.expiresAt <= Date.now()) {
      this.store.delete(key);
      return undefined;
    }
    return e;
  }

  async exec<T>(command: Command): Promise<T> {
    const [rawOp, rawKey, ...args] = command;
    const op = String(rawOp).toUpperCase();
    const key = String(rawKey);
    switch (op) {
      case "GET": {
        const e = this.live(key);
        return (typeof e?.value === "string" ? e.value : null) as T;
      }
      case "SET": {
        const exIndex = args.findIndex((a) => String(a).toUpperCase() === "EX");
        const ttl = exIndex >= 0 ? Number(args[exIndex + 1]) : null;
        this.store.set(key, { value: String(args[0]), expiresAt: ttl ? Date.now() + ttl * 1000 : null });
        return "OK" as T;
      }
      case "INCR": {
        const e = this.live(key);
        const next = (typeof e?.value === "string" ? Number(e.value) : 0) + 1;
        this.store.set(key, { value: String(next), expiresAt: e?.expiresAt ?? null });
        return next as T;
      }
      case "EXPIRE": {
        const e = this.live(key);
        if (!e) return 0 as T;
        const nx = args.some((a) => String(a).toUpperCase() === "NX");
        if (nx && e.expiresAt !== null) return 0 as T;
        e.expiresAt = Date.now() + Number(args[0]) * 1000;
        return 1 as T;
      }
      case "DEL":
        return (this.store.delete(key) ? 1 : 0) as T;
      case "SADD": {
        const e = this.live(key);
        const set = e?.value instanceof Set ? e.value : new Set<string>();
        const before = set.size;
        for (const a of args) set.add(String(a));
        this.store.set(key, { value: set, expiresAt: e?.expiresAt ?? null });
        return (set.size - before) as T;
      }
      case "SISMEMBER": {
        const e = this.live(key);
        return (e?.value instanceof Set && e.value.has(String(args[0])) ? 1 : 0) as T;
      }
      default:
        throw new Error(`MemoryRedis : commande non supportée ${op}`);
    }
  }

  async pipeline<T extends unknown[]>(commands: Command[]): Promise<T> {
    const out: unknown[] = [];
    for (const c of commands) out.push(await this.exec(c));
    return out as T;
  }
}

let client: RedisLike | null = null;

export function getRedis(): RedisLike {
  if (client) return client;
  const url = optionalServerEnv("UPSTASH_REDIS_REST_URL");
  const token = optionalServerEnv("UPSTASH_REDIS_REST_TOKEN");
  if (url && token) {
    client = new UpstashRest(url.replace(/\/$/, ""), token);
  } else {
    if (isProduction) {
      captureWarning("Upstash non configuré en production : cache et rate limiting NON partagés entre instances");
    }
    client = new MemoryRedis();
  }
  return client;
}
