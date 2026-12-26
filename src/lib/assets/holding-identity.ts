import type { HoldingItem } from "./content.ts";

/** ISIN takes precedence; names are only a fallback where no ISIN was published. */
export function normalizeHoldingKey(h: HoldingItem): string {
  if (h.isin) return `isin:${h.isin.toUpperCase()}`;
  return `name:${h.name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim()}`;
}

/** Preserve raw source in DB. Exact duplicates count once; conflicting weights are
 * unknown, never blindly added (the source may have repeated or split positions).
 */
export function dedupeHoldings(holdings: readonly HoldingItem[]): { items: HoldingItem[]; duplicateCount: number } {
  const values = new Map<string, HoldingItem>();
  let duplicateCount = 0;
  for (const h of holdings) {
    const key = normalizeHoldingKey(h);
    const previous = values.get(key);
    if (!previous) values.set(key, { ...h });
    else {
      duplicateCount++;
      if (previous.weight_pct !== h.weight_pct) previous.weight_pct = null;
    }
  }
  return { items: [...values.values()], duplicateCount };
}
