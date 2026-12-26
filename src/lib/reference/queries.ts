import "server-only";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { cachedInNamespace, CACHE_NAMESPACES } from "@/lib/connectors/cache";
import { sameIdentity, safeOfficialUrl, sanitizeReferenceQuery, validReferenceId } from "./identity";

export const REFERENCE_PAGE_SIZE = 30;

export type ReferenceMarket = "eu" | "us" | "brvm";
export const REFERENCE_VENUES = ["all", "XPAR", "XETA", "ETFP", "XAMS"] as const;
export type ReferenceVenue = (typeof REFERENCE_VENUES)[number];

export interface ReferenceRow {
  id: string;
  isin: string | null;
  ticker: string | null;
  name: string;
  currency: string;
  venue_mic: string;
  venues: string[];
  first_trade_date: string | null;
  data_as_of: string;
  pea_eligible: boolean;
  market: "EU" | "BRVM" | "US";
  source_url: string | null;
  instrument_type: "etf" | "equity";
  pea_verified_at: string | null;
}

export interface ReferenceFilters {
  market: ReferenceMarket;
  q: string | null;
  venue: ReferenceVenue;
  pea: boolean;
  page: number;
}

export interface ReferencePage {
  items: ReferenceRow[];
  total: number;
  pageCount: number;
  dataAsOf: string | null;
}

export function parseReferenceFilters(sp: { m?: string; q?: string; venue?: string; pea?: string; page?: string }): ReferenceFilters {
  const market: ReferenceMarket = sp.m === "brvm" ? "brvm" : sp.m === "us" ? "us" : "eu";
  const venue = (REFERENCE_VENUES as readonly string[]).includes(sp.venue ?? "") ? (sp.venue as ReferenceVenue) : "all";
  return {
    market,
    q: sanitizeReferenceQuery(sp.q),
    venue: market === "eu" ? venue : "all",
    pea: market === "eu" && sp.pea === "1",
    page: Math.max(1, Math.min(10_000, Number.parseInt(sp.page ?? "1", 10) || 1)),
  };
}

/** Places de la zone euro : EUR est la devise par défaut du journal, pas une cotation confirmée. */
const EURO_VENUES = new Set(["XPAR", "XAMS", "XBRU", "XLIS", "XMIL", "ETLX", "XETA", "ETFP", "XMAD", "XWBO", "XHEL"]);
const EURONEXT = new Set(["XPAR", "XAMS", "XBRU", "XLIS"]);

/** Devise de la ligne de journal (même règle que reference_journal_asset en base), ou null. */
export function journalCurrency(row: Pick<ReferenceRow, "market" | "venue_mic" | "currency">): "EUR" | "USD" | "XOF" | null {
  if (row.market === "BRVM") return "XOF";
  if (row.market === "US") return "USD";
  if (EURO_VENUES.has(row.venue_mic)) return "EUR";
  return row.currency === "EUR" || row.currency === "USD" ? row.currency : null;
}

export type OfficialSite = "euronextParis" | "euronext" | "frankfurt" | "brvm" | "sec" | "esma";

/**
 * Lien vers une page officielle : la place de cotation quand on sait construire
 * l'adresse de la fiche (Euronext, Deutsche Börse), sinon le registre de l'ESMA ou la BRVM.
 */
export function officialLink(row: ReferenceRow, locale: string): { href: string; site: OfficialSite } {
  if (row.market === "BRVM") return { href: safeOfficialUrl(row.source_url, ["www.brvm.org", "brvm.org"], "https://www.brvm.org/fr/cours-actions/0"), site: "brvm" };
  if (row.market === "US") return { href: safeOfficialUrl(row.source_url, ["www.sec.gov", "sec.gov"], "https://www.sec.gov/edgar/search/"), site: "sec" };
  const lang = locale === "fr" ? "fr" : "en";
  const isin = encodeURIComponent(row.isin ?? "");
  if (row.venues.includes("XPAR")) return { href: `https://live.euronext.com/${lang}/product/etfs/${isin}-XPAR`, site: "euronextParis" };
  const euronext = row.venues.find((v) => EURONEXT.has(v));
  if (euronext) return { href: `https://live.euronext.com/${lang}/product/etfs/${isin}-${euronext}`, site: "euronext" };
  if (row.venues.includes("XETA")) return { href: `https://www.boerse-frankfurt.de/etf/${isin}`, site: "frankfurt" };
  return { href: "https://registers.esma.europa.eu/publication/searchRegister?core=esma_registers_firds", site: "esma" };
}

/** Link to the actual register that supplied identity metadata, separate from a trading venue. */
export function registryUrl(row: ReferenceRow): string {
  if (row.market === "BRVM") return safeOfficialUrl(row.source_url, ["www.brvm.org","brvm.org"], "https://www.brvm.org/fr/cours-actions/0");
  if (row.market === "US") return safeOfficialUrl(row.source_url, ["www.sec.gov","sec.gov"], "https://www.sec.gov/edgar/search/");
  return safeOfficialUrl(row.source_url, ["registers.esma.europa.eu","www.esma.europa.eu"], "https://registers.esma.europa.eu/publication/searchRegister?core=esma_registers_firds");
}

const COLUMNS = "id, isin, ticker, name, currency, venue_mic, venues, first_trade_date, data_as_of, pea_eligible, market, source_url, instrument_type, pea_verified_at";

/**
 * Page du référentiel (lecture membre, RLS : tout membre connecté). Recherche nettoyée : aucune syntaxe PostgREST possible.
 * Données identiques pour tous les membres (aucune donnée personnelle) : les pages SANS recherche texte sont servies
 * depuis le cache partagé (5 min, invalidé à chaque changement d'éligibilité PEA via bumpNamespace) ; la recherche
 * texte n'est pas mise en cache et son débit est limité par membre (page /assets/etf).
 */
export async function getReferencePage(f: ReferenceFilters): Promise<ReferencePage> {
  if (f.q) return loadReferencePage(f);
  const key = `reference:${f.market}:${f.venue}:${f.pea ? 1 : 0}:${f.page}`;
  return cachedInNamespace(CACHE_NAMESPACES.catalog, key, 300, () => loadReferencePage(f));
}

async function loadReferencePage(f: ReferenceFilters): Promise<ReferencePage> {
  const supabase = await createSupabaseServerClient();
  const from = (f.page - 1) * REFERENCE_PAGE_SIZE;
  const dbMarket = f.market === "brvm" ? "BRVM" : f.market === "us" ? "US" : "EU";

  let query = supabase
    .from("reference_instruments")
    .select(COLUMNS, { count: "exact" })
    .eq("is_active", true)
    .eq("market", dbMarket)
    .order("name")
    .order("id")
    .range(from, from + REFERENCE_PAGE_SIZE - 1);
  if (f.venue !== "all") query = query.contains("venues", [f.venue]);
  if (f.pea) query = query.eq("pea_eligible", true).not("pea_verified_at", "is", null);
  if (f.q) {
    const like = `"*${f.q}*"`;
    query = f.q.length === 1 ? query.eq("ticker", f.q.toUpperCase()) : query.or(`name.ilike.${like},isin.ilike.${like},ticker.ilike.${like}`);
  }
  // Les deux lectures partent en parallèle (un seul aller-retour de latence)
  const [{ data, error, count }, { data: latest }] = await Promise.all([
    query,
    supabase.from("reference_instruments").select("data_as_of").eq("market", dbMarket).order("data_as_of", { ascending: false }).limit(1).maybeSingle(),
  ]);
  if (error && error.code !== "PGRST103") throw new Error(error.message);

  const total = count ?? 0;
  return {
    items: (data ?? []) as ReferenceRow[],
    total,
    pageCount: Math.max(1, Math.ceil(total / REFERENCE_PAGE_SIZE)),
    dataAsOf: (latest?.data_as_of as string | undefined) ?? null,
  };
}

/** Single factual file; no materialization or user data writes on page navigation. */
export async function getReferenceById(id: string): Promise<ReferenceRow | null> {
  if (!validReferenceId(id)) return null;
  const db = await createSupabaseServerClient();
  // No arbitrary-ID negative cache: malformed/missing identities must not consume Redis.
  const { data, error } = await db.from("reference_instruments").select(COLUMNS)
    .eq("id", id).eq("is_active", true).maybeSingle();
  if (error) throw new Error(error.message);
  return data as ReferenceRow | null;
}

type AssetIdentity = { id: string; market: string; isin: string | null; ticker: string | null };

/** Exact symbol + market fallback only when no official ISIN is supplied. No name matching. */
export async function getLinkedEditorialAsset(ref: ReferenceRow): Promise<AssetIdentity | null> {
  const db = await createSupabaseServerClient();
  let query = db.from("assets").select("id, market, isin, ticker")
    .eq("market", ref.market).eq("published_status", "published").eq("origin", "editorial").eq("is_demo", false);
  if (ref.isin) query = query.eq("isin", ref.isin);
  else if (ref.ticker) query = query.eq("ticker", ref.ticker);
  else return null;
  const { data, error } = await query.maybeSingle();
  if (error) throw new Error(error.message);
  return data && sameIdentity(ref, data as AssetIdentity) ? data as AssetIdentity : null;
}

export async function getReferenceForAsset(asset: AssetIdentity): Promise<ReferenceRow | null> {
  const db = await createSupabaseServerClient();
  let query = db.from("reference_instruments").select(COLUMNS).eq("market", asset.market).eq("is_active", true);
  if (asset.isin) query = query.eq("isin", asset.isin);
  else if (asset.ticker) query = query.eq("ticker", asset.ticker).is("isin", null);
  else return null;
  const { data, error } = await query.maybeSingle();
  if (error) throw new Error(error.message);
  // A US/BRVM record may not provide an ISIN whereas the editorial file does.
  if (!data && asset.ticker && asset.isin) {
    const second = await db.from("reference_instruments").select(COLUMNS).eq("market", asset.market)
      .eq("ticker", asset.ticker).is("isin", null).eq("is_active", true).maybeSingle();
    if (second.error) throw new Error(second.error.message);
    return second.data && sameIdentity(second.data as ReferenceRow, asset) ? second.data as ReferenceRow : null;
  }
  return data && sameIdentity(data as ReferenceRow, asset) ? data as ReferenceRow : null;
}

/** Exact count across all three markets, excluding any inactive records. */
export async function getActiveReferenceCount(): Promise<number> {
  const db = await createSupabaseServerClient();
  return cachedInNamespace(CACHE_NAMESPACES.catalog, "reference:active-count:v3", 300, async () => {
    const { error, count } = await db.from("reference_instruments").select("id", { count: "exact", head: true }).eq("is_active", true);
    if (error) throw new Error(error.message);
    return count ?? 0;
  });
}
