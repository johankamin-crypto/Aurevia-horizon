import "server-only";
import { getRedis } from "./redis";
import { captureError } from "./monitoring";

/**
 * Cache partagé côté serveur (catalogue publié, cotations, overlap, cours/quiz).
 * Règle de charge : AUCUNE donnée commune n'est recalculée par clic utilisateur.
 * Seules des données NON personnelles doivent passer par ce cache.
 *
 * Invalidation par espace de noms versionné : chaque clé d'un espace inclut sa
 * version courante ; `bumpNamespace()` incrémente la version (INCR atomique, O(1))
 * et rend instantanément obsolètes toutes les clés de l'espace (pages filtrées,
 * fiches, options du journal), qui expirent ensuite seules via leur TTL.
 */

const PREFIX = "ah:cache:v1:";
const inflight = new Map<string, Promise<unknown>>();

export async function cached<T>(key: string, ttlSeconds: number, loader: () => Promise<T>): Promise<T> {
  const fullKey = PREFIX + key;
  const redis = getRedis();

  try {
    const hit = await redis.exec<string | null>(["GET", fullKey]);
    if (hit !== null && hit !== undefined) return JSON.parse(hit) as T;
  } catch (error) {
    captureError(error, { where: "cache.get", key });
  }

  // Anti-stampede intra-instance : un seul chargement concurrent par clé
  const pending = inflight.get(fullKey) as Promise<T> | undefined;
  if (pending) return pending;

  const promise = (async () => {
    try {
      const value = await loader();
      // « Introuvable » (null) n'est jamais mis en cache : des identifiants aléatoires
      // ne peuvent pas remplir Redis, et une fiche publiée apparaît immédiatement.
      if (value === null || value === undefined) return value;
      try {
        await redis.exec(["SET", fullKey, JSON.stringify(value), "EX", ttlSeconds]);
      } catch (error) {
        captureError(error, { where: "cache.set", key });
      }
      return value;
    } finally {
      inflight.delete(fullKey);
    }
  })();
  inflight.set(fullKey, promise);
  return promise;
}

export async function invalidate(key: string): Promise<void> {
  try {
    await getRedis().exec(["DEL", PREFIX + key]);
  } catch (error) {
    captureError(error, { where: "cache.invalidate", key });
  }
}

export const CACHE_NAMESPACES = {
  /** Catalogue publié : pages filtrées, fiches /assets/[id], options du journal */
  catalog: "catalog",
} as const;
export type CacheNamespace = (typeof CACHE_NAMESPACES)[keyof typeof CACHE_NAMESPACES];

const versionKey = (ns: CacheNamespace) => `${PREFIX}ns:${ns}:version`;

/** Version courante d'un espace. En cas de panne Redis : "nocache" => lecture directe en base. */
async function namespaceVersion(ns: CacheNamespace): Promise<string | null> {
  try {
    const v = await getRedis().exec<string | number | null>(["GET", versionKey(ns)]);
    return v === null || v === undefined ? "0" : String(v);
  } catch (error) {
    captureError(error, { where: "cache.namespaceVersion", ns });
    return null;
  }
}

export async function cachedInNamespace<T>(
  ns: CacheNamespace,
  key: string,
  ttlSeconds: number,
  loader: () => Promise<T>,
): Promise<T> {
  const version = await namespaceVersion(ns);
  // Sans version fiable, on ne risque pas de servir une donnée périmée : on lit la base.
  if (version === null) return loader();
  return cached(`${ns}:v${version}:${key}`, ttlSeconds, loader);
}

/** Invalidation immédiate de tout l'espace. Renvoie false si Redis n'a pas pu être joint. */
export async function bumpNamespace(ns: CacheNamespace): Promise<boolean> {
  try {
    await getRedis().exec(["INCR", versionKey(ns)]);
    return true;
  } catch (error) {
    captureError(error, { where: "cache.bumpNamespace", ns });
    return false;
  }
}
