import { z } from "zod";
import type { AssetClass, LiquidityTier, Market } from "../domain/enums.ts";

/**
 * Filtres du catalogue /assets.
 * Toute valeur inconnue retombe sur « all » : le nombre de combinaisons (donc de
 * clés de cache) reste borné, et aucune saisie libre n'atteint la requête SQL.
 */
const choice = <T extends readonly [string, ...string[]]>(values: T) =>
  z
    .string()
    .optional()
    .transform((v) => ((values as readonly string[]).includes(v ?? "") ? (v as T[number]) : ("all" as const)));

export const MARKET_FILTERS = ["euronext", "us", "brvm"] as const;
export const CLASS_FILTERS = ["etf", "equity", "brvm_equity"] as const;
export const PEA_FILTERS = ["yes", "no"] as const;
export const HORIZON_FILTERS = ["long", "medium", "short"] as const;
export const LIQUIDITY_FILTERS = ["low", "medium", "high"] as const;
export const REPLICATION_FILTERS = ["physical", "synthetic"] as const;
export const DISTRIBUTION_FILTERS = ["accumulating", "distributing"] as const;
/** Fraîcheur de data_as_of : ≤ 30 j, ≤ 90 j, > 120 j (« À actualiser »), absente */
export const FRESHNESS_FILTERS = ["30d", "90d", "stale", "pending"] as const;

/**
 * Recherche texte (nom, ISIN, ticker) : lettres, chiffres, espace, point, tiret ; 40 caractères.
 * Tout autre caractère est retiré : rien d'interprétable par PostgREST (virgule, parenthèse,
 * guillemet, astérisque) ne peut atteindre la requête.
 */
export function sanitizeQuery(raw: string | undefined | null): string | null {
  const q = (raw ?? "")
    .normalize("NFC")
    .replace(/[^\p{L}\p{N} .\-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 40)
    .trim();
  return q.length >= 2 ? q : null;
}

export const catalogFiltersSchema = z.object({
  market: choice(MARKET_FILTERS),
  class: choice(CLASS_FILTERS),
  pea: choice(PEA_FILTERS),
  horizon: choice(HORIZON_FILTERS),
  liquidity: choice(LIQUIDITY_FILTERS),
  replication: choice(REPLICATION_FILTERS),
  distribution: choice(DISTRIBUTION_FILTERS),
  freshness: choice(FRESHNESS_FILTERS),
  q: z
    .string()
    .optional()
    .transform((v) => sanitizeQuery(v)),
  page: z
    .string()
    .optional()
    .transform((v) => {
      const n = Number(v);
      return Number.isInteger(n) && n >= 1 && n <= 500 ? n : 1;
    }),
});

export type CatalogFilters = z.infer<typeof catalogFiltersSchema>;

export function parseCatalogFilters(params: Record<string, string | string[] | undefined>): CatalogFilters {
  const flat: Record<string, string | undefined> = {};
  for (const [k, v] of Object.entries(params)) flat[k] = Array.isArray(v) ? v[0] : v;
  return catalogFiltersSchema.parse(flat);
}

/** Valeurs d'URL -> valeurs en base. */
export const MARKET_TO_DB: Record<(typeof MARKET_FILTERS)[number], Market> = { euronext: "EU", us: "US", brvm: "BRVM" };
export const CLASS_TO_DB: Record<(typeof CLASS_FILTERS)[number], AssetClass> = {
  etf: "etf_pea",
  equity: "equity",
  brvm_equity: "brvm",
};
export const LIQUIDITY_TO_DB: Record<(typeof LIQUIDITY_FILTERS)[number], LiquidityTier> = {
  low: "low",
  medium: "medium",
  high: "high",
};

/**
 * Clé de cache canonique (ordre fixe). Les recherches texte ne sont PAS mises en cache
 * (cardinalité illimitée : elles rempliraient Redis) — voir isCacheable().
 */
export function catalogCacheKey(f: CatalogFilters): string {
  return `list:m=${f.market}:c=${f.class}:p=${f.pea}:h=${f.horizon}:l=${f.liquidity}:r=${f.replication}:d=${f.distribution}:f=${f.freshness}:pg=${f.page}`;
}

export function isCacheable(f: CatalogFilters): boolean {
  return f.q === null;
}

export function hasActiveFilters(f: CatalogFilters): boolean {
  return (
    f.q !== null ||
    (["market", "class", "pea", "horizon", "liquidity", "replication", "distribution", "freshness"] as const).some((k) => f[k] !== "all")
  );
}

/** Bornes de fraîcheur (dates ISO, jour UTC). */
export function freshnessBounds(f: CatalogFilters["freshness"], now: Date = new Date()): { gte?: string; lt?: string; isNull?: true } | null {
  const day = (n: number) => new Date(now.getTime() - n * 86_400_000).toISOString().slice(0, 10);
  switch (f) {
    case "30d":
      return { gte: day(30) };
    case "90d":
      return { gte: day(90) };
    case "stale":
      return { lt: day(120) };
    case "pending":
      return { isNull: true };
    default:
      return null;
  }
}

/** Query string conservant les filtres actifs (page exclue sauf si demandée). */
export function catalogQuery(f: CatalogFilters, page?: number): string {
  const sp = new URLSearchParams();
  if (f.q) sp.set("q", f.q);
  for (const k of ["market", "class", "pea", "horizon", "liquidity", "replication", "distribution", "freshness"] as const) {
    if (f[k] !== "all") sp.set(k, f[k]);
  }
  if (page && page > 1) sp.set("page", String(page));
  const s = sp.toString();
  return s ? `?${s}` : "";
}

/**
 * Filtres avancés (recherche texte, réplication, distribution, fraîcheur) :
 * offre payante. Les filtres de base (marché, classe, PEA, horizon, liquidité)
 * restent ouverts à tous. Fonction pure : l'appelant décide du droit côté serveur.
 */
export const ADVANCED_FILTER_KEYS = ["q", "replication", "distribution", "freshness"] as const;

export function hasAdvancedFilters(f: CatalogFilters): boolean {
  return f.q !== null || f.replication !== "all" || f.distribution !== "all" || f.freshness !== "all";
}

export function stripAdvancedFilters(f: CatalogFilters): { filters: CatalogFilters; stripped: boolean } {
  if (!hasAdvancedFilters(f)) return { filters: f, stripped: false };
  return { filters: { ...f, q: null, replication: "all", distribution: "all", freshness: "all" }, stripped: true };
}
