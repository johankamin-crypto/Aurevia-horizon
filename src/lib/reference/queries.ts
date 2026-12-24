import "server-only";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { cachedInNamespace, CACHE_NAMESPACES } from "@/lib/connectors/cache";
import { sanitizeQuery } from "@/lib/assets/catalog-filters";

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
    q: sanitizeQuery(sp.q),
    venue: market === "eu" ? venue : "all",
    pea: market === "eu" && sp.pea === "1",
    page: Math.max(1, Math.min(10_000, Number.parseInt(sp.page ?? "1", 10) || 1)),
  };
}

/** Places de la zone euro : cotation en euros, quelle que soit la devise du fonds. */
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
  if (row.market === "BRVM") return { href: row.source_url ?? "https://www.brvm.org/fr/cours-actions/0", site: "brvm" };
  if (row.market === "US") return { href: row.source_url ?? "https://www.sec.gov/edgar/search/", site: "sec" };
  const lang = locale === "fr" ? "fr" : "en";
  const isin = encodeURIComponent(row.isin ?? "");
  if (row.venues.includes("XPAR")) return { href: `https://live.euronext.com/${lang}/product/etfs/${isin}-XPAR`, site: "euronextParis" };
  const euronext = row.venues.find((v) => EURONEXT.has(v));
  if (euronext) return { href: `https://live.euronext.com/${lang}/product/etfs/${isin}-${euronext}`, site: "euronext" };
  if (row.venues.includes("XETA")) return { href: `https://www.boerse-frankfurt.de/etf/${isin}`, site: "frankfurt" };
  return { href: "https://registers.esma.europa.eu/publication/searchRegister?core=esma_registers_firds", site: "esma" };
}

const COLUMNS = "id, isin, ticker, name, currency, venue_mic, venues, first_trade_date, data_as_of, pea_eligible, market, source_url";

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
  if (f.pea) query = query.eq("pea_eligible", true);
  if (f.q) {
    const like = `"*${f.q}*"`;
    query = query.or(`name.ilike.${like},isin.ilike.${like},ticker.ilike.${like}`);
  }
  // Les deux lectures partent en parallèle (un seul aller-retour de latence)
  const [{ data, error, count }, { data: latest }] = await Promise.all([
    query,
    supabase.from("reference_instruments").select("data_as_of").eq("market", dbMarket).order("data_as_of", { ascending: false }).limit(1).maybeSingle(),
  ]);
  if (error) throw new Error(error.message);

  const total = count ?? 0;
  return {
    items: (data ?? []) as ReferenceRow[],
    total,
    pageCount: Math.max(1, Math.ceil(total / REFERENCE_PAGE_SIZE)),
    dataAsOf: (latest?.data_as_of as string | undefined) ?? null,
  };
}
