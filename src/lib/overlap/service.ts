import "server-only";
import { createHash } from "node:crypto";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { cachedInNamespace, CACHE_NAMESPACES } from "@/lib/connectors/cache";
import { getPublishedAsset } from "@/lib/assets/queries";
import { readHoldings } from "@/lib/assets/content";
import { dedupeHoldings } from "@/lib/assets/holding-identity";
import { sanitizeReferenceQuery } from "@/lib/reference/identity";
import { computeOverlap, OVERLAP_LIMITS, type EtfComposition, type OverlapResult } from "./compute";

/**
 * Service serveur du vérificateur d'overlap.
 *  - Aucune source externe : uniquement les compositions publiées en base (saisies/validées par l'admin).
 *  - Cache partagé (espace « catalog ») : il est invalidé à CHAQUE enregistrement ou changement de
 *    statut d'une fiche (Brique 2). La clé contient en plus une empreinte des données (date de
 *    mise à jour + date de composition de chaque ETF) : un résultat ne peut pas survivre à une
 *    modification, même si l'invalidation Redis échouait.
 */

export interface EtfOption {
  id: string;
  name: string;
  ticker: string | null;
  isin: string | null;
  pea_eligible: boolean;
  is_demo: boolean;
  holdings_as_of: string | null;
  holdings_count: number;
}

const OPTION_COLUMNS = "id, name, ticker, isin, pea_eligible, is_demo, asset_details(top_holdings_as_of, top_holdings_json)";
const OVERLAP_OPTION_PAGE = 40;

type EtfOptionRow = Omit<EtfOption, "holdings_as_of" | "holdings_count"> & {
  asset_details: { top_holdings_as_of: string | null; top_holdings_json: unknown } | Array<{ top_holdings_as_of: string | null; top_holdings_json: unknown }> | null;
};
function toOptions(rows: EtfOptionRow[]): EtfOption[] {
  return rows.map(({ asset_details, ...a }) => {
    const d = Array.isArray(asset_details) ? asset_details[0] : asset_details;
    return { ...a, holdings_as_of: d?.top_holdings_as_of ?? null, holdings_count: dedupeHoldings(readHoldings(d?.top_holdings_json)).items.length };
  });
}

/** Search/page all published ETFs (legacy etf_pea class includes non-PEA funds).
 * Selected IDs are fetched separately, so a selection survives page navigation.
 */
export async function getOverlapEtfOptions({ q: raw, page, selectedIds }: { q?: string | null; page: number; selectedIds: string[] }): Promise<{ items: EtfOption[]; pageCount: number }> {
  const db = await createSupabaseServerClient();
  const q = sanitizeReferenceQuery(raw);
  const load = async () => {
    const from = (page - 1) * OVERLAP_OPTION_PAGE;
    let query = db.from("assets").select(OPTION_COLUMNS, { count: "exact" })
      .eq("published_status", "published").eq("asset_class", "etf_pea")
      .order("name").order("id").range(from, from + OVERLAP_OPTION_PAGE - 1);
    if (q) {
      const match = `"*${q}*"`;
      query = q.length === 1 ? query.eq("ticker", q.toUpperCase()) : query.or(`name.ilike.${match},isin.ilike.${match},ticker.ilike.${match}`);
    }
    const { data, error, count } = await query;
    if (error && error.code !== "PGRST103") throw new Error(error.message);
    return { items: toOptions((data ?? []) as EtfOptionRow[]), pageCount: Math.max(1, Math.ceil((count ?? 0) / OVERLAP_OPTION_PAGE)) };
  };
  const pageResult = q || page > 1 ? await load() : await cachedInNamespace(CACHE_NAMESPACES.catalog, "overlap:etf-options:v3", 300, load);
  const missing = selectedIds.filter((id) => !pageResult.items.some((a) => a.id === id));
  if (!missing.length) return pageResult;
  const { data, error } = await db.from("assets").select(OPTION_COLUMNS)
    .eq("published_status", "published").eq("asset_class", "etf_pea").in("id", missing);
  if (error) throw new Error(error.message);
  return { ...pageResult, items: [...toOptions((data ?? []) as EtfOptionRow[]), ...pageResult.items] };
}

/** ETF présents dans les lignes ACTIVES du journal du membre (lecture RLS). */
export async function getMyJournalEtfIds(userId: string): Promise<string[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("investment_journal_entries")
    .select("asset_id, assets!inner(asset_class)")
    .eq("user_id", userId)
    .eq("is_active", true)
    .eq("assets.asset_class", "etf_pea")
    .limit(200);
  if (error) throw new Error(error.message);
  return [...new Set(((data ?? []) as Array<{ asset_id: string }>).map((r) => r.asset_id))].sort();
}

export interface Comparison {
  result: OverlapResult | null;
  /** Identifiants demandés mais introuvables, non publiés ou qui ne sont pas des ETF */
  missing: string[];
  names: Record<string, string>;
}

export async function compareEtfs(sortedIds: string[]): Promise<Comparison> {
  const assets = await Promise.all(sortedIds.map((id) => getPublishedAsset(id)));
  const etfs: EtfComposition[] = [];
  const missing: string[] = [];
  const fingerprint: string[] = [];
  const names: Record<string, string> = {};

  sortedIds.forEach((id, i) => {
    const a = assets[i];
    if (!a || a.asset_class !== "etf_pea") {
      missing.push(id);
      return;
    }
    names[id] = a.name;
    const d = a.asset_details;
    etfs.push({ assetId: id, name: a.name, isDemo: a.is_demo, holdings: readHoldings(d?.top_holdings_json), asOf: d?.top_holdings_as_of ?? null });
    fingerprint.push(`${id}|${a.updated_at}|${d?.top_holdings_as_of ?? "-"}`);
  });

  if (etfs.length < OVERLAP_LIMITS.minEtfs) return { result: null, missing, names };

  const digest = createHash("sha256").update(fingerprint.join(";")).digest("hex").slice(0, 16);
  const key = `overlap:v1:${etfs.map((e) => e.assetId).join(",")}:${digest}`;
  const result = await cachedInNamespace(CACHE_NAMESPACES.catalog, key, 300, async () => computeOverlap(etfs));
  return { result, missing, names };
}
