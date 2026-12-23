import "server-only";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { sanitizeQuery } from "@/lib/assets/catalog-filters";

export const REFERENCE_PAGE_SIZE = 30;

export interface ReferenceRow {
  isin: string;
  name: string;
  currency: string;
  venue_mic: string;
  first_trade_date: string | null;
  data_as_of: string;
}

export interface ReferencePage {
  items: ReferenceRow[];
  total: number;
  page: number;
  pageCount: number;
  q: string | null;
  dataAsOf: string | null;
}

/** MIC des places Euronext, pour construire le lien vers la page officielle. */
const EURONEXT_MICS = new Set(["XPAR", "XAMS", "XBRU", "XLIS", "XMSM", "XOSL", "ETLX", "XMIL"]);

/** Places Euronext de la zone euro : cotation en euros, quelle que soit la devise du fonds. */
const EURO_VENUES = new Set(["XPAR", "XAMS", "XBRU", "XLIS", "XMIL", "ETLX"]);

/** Devise de la ligne de journal (même règle que reference_journal_asset en base), ou null. */
export function journalCurrency(mic: string, fundCurrency: string): "EUR" | "USD" | null {
  if (EURO_VENUES.has(mic)) return "EUR";
  return fundCurrency === "EUR" || fundCurrency === "USD" ? fundCurrency : null;
}

export function officialUrl(isin: string, mic: string, locale: string): string | null {
  if (!EURONEXT_MICS.has(mic)) return null;
  const lang = locale === "fr" ? "fr" : "en";
  return `https://live.euronext.com/${lang}/product/etfs/${encodeURIComponent(isin)}-${encodeURIComponent(mic)}`;
}

/**
 * Page du référentiel (lecture membre, RLS : tout membre connecté).
 * La recherche passe par le même nettoyage que le catalogue : aucune syntaxe PostgREST possible.
 */
export async function getReferencePage(rawQ: string | undefined, rawPage: string | undefined): Promise<ReferencePage> {
  const supabase = await createSupabaseServerClient();
  const q = sanitizeQuery(rawQ);
  const requested = Math.max(1, Math.min(10_000, Number.parseInt(rawPage ?? "1", 10) || 1));
  const from = (requested - 1) * REFERENCE_PAGE_SIZE;

  let query = supabase
    .from("reference_instruments")
    .select("isin, name, currency, venue_mic, first_trade_date, data_as_of", { count: "exact" })
    .eq("is_active", true)
    .order("name")
    .order("isin")
    .range(from, from + REFERENCE_PAGE_SIZE - 1);
  if (q) {
    const like = `"*${q}*"`;
    query = query.or(`name.ilike.${like},isin.ilike.${like}`);
  }
  const { data, error, count } = await query;
  if (error) throw new Error(error.message);

  const { data: latest } = await supabase
    .from("reference_instruments")
    .select("data_as_of")
    .order("data_as_of", { ascending: false })
    .limit(1)
    .maybeSingle();

  const total = count ?? 0;
  return {
    items: (data ?? []) as ReferenceRow[],
    total,
    page: requested,
    pageCount: Math.max(1, Math.ceil(total / REFERENCE_PAGE_SIZE)),
    q,
    dataAsOf: (latest?.data_as_of as string | undefined) ?? null,
  };
}
