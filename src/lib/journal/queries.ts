import "server-only";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { cachedInNamespace, CACHE_NAMESPACES } from "@/lib/connectors/cache";
import { decodeCursor, encodeCursor, keysetFilter } from "@/components/pagination";
import { sanitizeReferenceQuery, validReferenceId } from "@/lib/reference/identity";
import type { AssetOptionRow, JournalEntryRow, JournalReviewRow, JournalTotalRow } from "@/lib/db/types";
import { totalsParams, type JournalFilters } from "./filters";

export const ENTRIES_PAGE_SIZE = 20;
export const REVIEWS_PAGE_SIZE = 12;

const ENTRY_COLUMNS =
  "id, user_id, asset_id, account_wrapper, horizon, monthly_amount, monthly_currency, investment_day_of_month, personal_thesis, personal_review_trigger, alert_mode, is_active, created_at, updated_at, assets(name, ticker, market, is_demo)";

/**
 * Catalogue PUBLIÉ pour le sélecteur d'actif.
 * Filtre explicite published_status = 'published' : le résultat est identique pour
 * tous les membres (et ne contient jamais de brouillon même si un admin remplit le cache),
 * donc il peut être partagé via le cache Redis (TTL 5 min, invalidé à chaque action éditoriale).
 */
const OPTION_COLUMNS = "id, name, ticker, asset_class, market, currency, pea_eligible, data_as_of, is_demo";
const OPTION_PAGE_SIZE = 40;

/** Server search traverses the full database; the selected ID is fetched separately.
 * Do not return thousands of options or silently drop a preselected option past rank 500.
 */
export async function searchPublishedAssetOptions(raw?: string, selectedId?: string): Promise<{ items: AssetOptionRow[]; total: number }> {
  const db = await createSupabaseServerClient();
  const q = sanitizeReferenceQuery(raw);
  const load = async () => {
    let query = db.from("assets").select(OPTION_COLUMNS, { count: "exact" })
      .eq("published_status", "published").in("lifecycle_status", ["announced", "active"])
      .order("name").order("id").limit(OPTION_PAGE_SIZE);
    if (q) {
      const match = `"*${q}*"`;
      query = q.length === 1 ? query.eq("ticker", q.toUpperCase()) : query.or(`name.ilike.${match},isin.ilike.${match},ticker.ilike.${match}`);
    }
    const { data, error, count } = await query;
    if (error) throw new Error(error.message);
    return { items: (data ?? []) as AssetOptionRow[], total: count ?? 0 };
  };
  const page = q ? await load() : await cachedInNamespace(CACHE_NAMESPACES.catalog, "journal-options:v3", 300, load);
  if (!validReferenceId(selectedId) || page.items.some((a) => a.id === selectedId)) return page;
  const { data, error } = await db.from("assets").select(OPTION_COLUMNS).eq("id", selectedId)
    .eq("published_status", "published").in("lifecycle_status", ["announced", "active"]).maybeSingle();
  if (error) throw new Error(error.message);
  return data ? { ...page, items: [data as AssetOptionRow, ...page.items] } : page;
}

export async function getPublishedAssetOptions(selectedId?: string): Promise<AssetOptionRow[]> {
  return (await searchPublishedAssetOptions(undefined, selectedId)).items;
}

export async function listJournalEntries(cursor?: string, filters: Partial<JournalFilters> = {}) {
  const status = filters.status ?? "all";
  const supabase = await createSupabaseServerClient();
  let query = supabase
    .from("investment_journal_entries")
    .select(ENTRY_COLUMNS)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(ENTRIES_PAGE_SIZE + 1);

  if (status !== "all") query = query.eq("is_active", status === "active");
  if (filters.wrapper && filters.wrapper !== "all") query = query.eq("account_wrapper", filters.wrapper);
  if (filters.horizon && filters.horizon !== "all") query = query.eq("horizon", filters.horizon);
  if (filters.currency && filters.currency !== "all") query = query.eq("monthly_currency", filters.currency);
  const decoded = decodeCursor(cursor);
  if (decoded) query = query.or(keysetFilter(decoded));

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  const rows = (data ?? []) as unknown as JournalEntryRow[];
  const page = rows.slice(0, ENTRIES_PAGE_SIZE);
  const last = page.at(-1);
  return {
    entries: page,
    nextCursor: rows.length > ENTRIES_PAGE_SIZE && last ? encodeCursor(last.created_at, last.id) : null,
    hasPrevious: Boolean(decoded),
  };
}

export async function getJournalEntry(id: string): Promise<JournalEntryRow | null> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.from("investment_journal_entries").select(ENTRY_COLUMNS).eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  return (data as unknown as JournalEntryRow) ?? null;
}

/** Totaux par devise des lignes ACTIVES (filtrables par enveloppe, horizon, devise). */
export async function getJournalTotals(filters?: JournalFilters): Promise<JournalTotalRow[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = filters
    ? await supabase.rpc("my_journal_totals_filtered", totalsParams(filters))
    : await supabase.rpc("my_journal_totals");
  if (error) throw new Error(error.message);
  return (data ?? []) as JournalTotalRow[];
}

const PERIOD_RE = /^\d{4}-\d{2}-01$/;

export async function listJournalReviews(entryId: string, cursor?: string) {
  const supabase = await createSupabaseServerClient();
  let query = supabase
    .from("journal_reviews")
    .select("id, journal_entry_id, period_month, note, decision_summary, allocated_amount_note, allocated_currency, created_at")
    .eq("journal_entry_id", entryId)
    .order("period_month", { ascending: false })
    .limit(REVIEWS_PAGE_SIZE + 1);

  // period_month est unique par ligne de journal : curseur simple et sûr
  const validCursor = cursor && PERIOD_RE.test(cursor) ? cursor : null;
  if (validCursor) query = query.lt("period_month", validCursor);

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  const rows = (data ?? []) as JournalReviewRow[];
  const page = rows.slice(0, REVIEWS_PAGE_SIZE);
  return {
    reviews: page,
    nextCursor: rows.length > REVIEWS_PAGE_SIZE ? (page.at(-1)?.period_month ?? null) : null,
    hasPrevious: Boolean(validCursor),
  };
}
