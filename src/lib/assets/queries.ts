import "server-only";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { bumpNamespace, cachedInNamespace, CACHE_NAMESPACES } from "@/lib/connectors/cache";
import { captureWarning } from "@/lib/connectors/monitoring";
import type { AssetCardRow, AssetDetailsRow, AssetWithDetails } from "@/lib/db/types";
import { CLASS_TO_DB, LIQUIDITY_TO_DB, MARKET_TO_DB, catalogCacheKey, freshnessBounds, isCacheable, type CatalogFilters } from "./catalog-filters";

export const CATALOG_PAGE_SIZE = 24;
const TTL_SECONDS = 300;

const CARD_COLUMNS =
  "id, isin, ticker, name, asset_class, market, pea_eligible, currency, lifecycle_status, liquidity_tier, data_as_of, is_demo, analysis_horizons, origin";

export interface CatalogPage {
  items: AssetCardRow[];
  total: number;
  page: number;
  pageCount: number;
}

/**
 * Page du catalogue PUBLIÉ, servie depuis le cache partagé (5 min).
 * Le filtre published_status = 'published' est explicite (en plus de la RLS) :
 * le résultat est identique pour tous et ne contient jamais de brouillon,
 * même si un admin remplit le cache.
 */
export async function getCatalogPage(f: CatalogFilters): Promise<CatalogPage> {
  const supabase = await createSupabaseServerClient();
  const load = async (): Promise<CatalogPage> => {
    const from = (f.page - 1) * CATALOG_PAGE_SIZE;
    const needsDetails = f.replication !== "all" || f.distribution !== "all";
    // !inner : seules les fiches dont le dossier correspond aux filtres de réplication / distribution
    const columns = needsDetails ? `${CARD_COLUMNS}, asset_details!inner(replication_type, distribution_policy)` : CARD_COLUMNS;
    let query = supabase
      .from("assets")
      .select(columns, { count: "exact" })
      .eq("published_status", "published")
      // Fiches rédigées uniquement : les lignes minimales du référentiel ont leur propre page
      .eq("origin", "editorial")
      .order("name")
      .order("id")
      .range(from, from + CATALOG_PAGE_SIZE - 1);

    if (f.market !== "all") query = query.eq("market", MARKET_TO_DB[f.market]);
    if (f.class !== "all") query = query.eq("asset_class", CLASS_TO_DB[f.class]);
    if (f.pea !== "all") query = query.eq("pea_eligible", f.pea === "yes");
    if (f.liquidity !== "all") query = query.eq("liquidity_tier", LIQUIDITY_TO_DB[f.liquidity]);
    if (f.horizon !== "all") query = query.contains("analysis_horizons", [f.horizon]);
    if (f.replication !== "all") query = query.eq("asset_details.replication_type", f.replication);
    if (f.distribution !== "all") query = query.eq("asset_details.distribution_policy", f.distribution);
    const fresh = freshnessBounds(f.freshness);
    if (fresh?.gte) query = query.gte("data_as_of", fresh.gte);
    if (fresh?.lt) query = query.lt("data_as_of", fresh.lt);
    if (fresh?.isNull) query = query.is("data_as_of", null);
    if (f.q) {
      // q est déjà nettoyé (lettres, chiffres, espace, point, tiret) : aucune syntaxe PostgREST possible
      const like = `"*${f.q}*"`;
      query = query.or(`name.ilike.${like},isin.ilike.${like},ticker.ilike.${like}`);
    }

    const { data, error, count } = await query;
    if (error) {
      // Page hors bornes (offset > total) : PostgREST répond 416 ; on renvoie une page vide
      if (error.code === "PGRST103") return { items: [], total: count ?? 0, page: f.page, pageCount: 0 };
      throw new Error(error.message);
    }
    const total = count ?? 0;
    const items = ((data ?? []) as unknown as Array<AssetCardRow & { asset_details?: unknown }>).map(({ asset_details: _d, ...card }) => card);
    return { items, total, page: f.page, pageCount: Math.max(1, Math.ceil(total / CATALOG_PAGE_SIZE)) };
  };

  // Recherche texte : lecture directe (non mise en cache, débit limité par la page)
  if (!isCacheable(f)) return load();
  return cachedInNamespace(CACHE_NAMESPACES.catalog, catalogCacheKey(f), TTL_SECONDS, load);
}

/**
 * Fiche publiée (cache 5 min). null si inexistante ou non publiée.
 *
 * Deux variantes, deux clés de cache distinctes (aucun empoisonnement croisé) :
 *  - "summary" : niveau 1 seulement, sans asset_details — pour le plan gratuit ;
 *  - "full"    : niveau 1 + dossier complet — à n'appeler QU'APRÈS
 *    canUseFeature(profile, "asset_dossier"). La RLS restrictive (migration 006)
 *    refuse de toute façon le dossier à un compte sans droit.
 */
export async function getPublishedAsset(id: string, variant: "full" | "summary" = "full"): Promise<AssetWithDetails | null> {
  const supabase = await createSupabaseServerClient();
  const columns = `${CARD_COLUMNS}, source_url, published_status, created_at, updated_at${variant === "full" ? ", asset_details(*)" : ""}`;
  return cachedInNamespace(CACHE_NAMESPACES.catalog, `asset:${id}:${variant}`, TTL_SECONDS, async () => {
    const { data, error } = await supabase.from("assets").select(columns).eq("id", id).eq("published_status", "published").maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) return null;
    const raw = data as unknown as Omit<AssetWithDetails, "asset_details"> & {
      asset_details?: AssetDetailsRow | AssetDetailsRow[] | null;
    };
    const details = Array.isArray(raw.asset_details) ? (raw.asset_details[0] ?? null) : (raw.asset_details ?? null);
    return { ...raw, asset_details: details };
  });
}

/**
 * Invalidation IMMÉDIATE du catalogue publié (pages, fiches, options du journal).
 * Appelée après chaque création, édition ou changement de statut réussi.
 */
export async function invalidateCatalog(reason: string): Promise<void> {
  const ok = await bumpNamespace(CACHE_NAMESPACES.catalog);
  if (!ok) captureWarning("Invalidation du catalogue impossible : données en cache jusqu'à 5 min", { reason });
}
