import { z } from "zod";
import { ACCOUNT_WRAPPERS, CURRENCIES, HORIZONS } from "../domain/enums.ts";

/** Filtres du journal : liste fermée, toute valeur inconnue retombe sur « all ». */
const choice = <T extends readonly [string, ...string[]]>(values: T) =>
  z
    .string()
    .optional()
    .transform((v) => ((values as readonly string[]).includes(v ?? "") ? (v as T[number]) : ("all" as const)));

export const journalFiltersSchema = z.object({
  status: choice(["active", "archived"] as const),
  wrapper: choice(ACCOUNT_WRAPPERS),
  horizon: choice(HORIZONS),
  currency: choice(CURRENCIES),
});

export type JournalFilters = z.infer<typeof journalFiltersSchema>;

export function parseJournalFilters(params: Record<string, string | string[] | undefined>): JournalFilters {
  const flat: Record<string, string | undefined> = {};
  for (const [k, v] of Object.entries(params)) flat[k] = Array.isArray(v) ? v[0] : v;
  return journalFiltersSchema.parse(flat);
}

/** Paramètres de la fonction SQL my_journal_totals_filtered (null = pas de filtre). */
export function totalsParams(f: JournalFilters) {
  return {
    p_wrapper: f.wrapper === "all" ? null : f.wrapper,
    p_horizon: f.horizon === "all" ? null : f.horizon,
    p_currency: f.currency === "all" ? null : f.currency,
  };
}

export function hasLineFilters(f: JournalFilters): boolean {
  return f.wrapper !== "all" || f.horizon !== "all" || f.currency !== "all";
}

/** Paramètres d'URL à conserver dans la pagination (valeurs « all » omises). */
export function journalExtraParams(f: JournalFilters): Record<string, string | undefined> {
  return Object.fromEntries(Object.entries(f).map(([k, v]) => [k, v === "all" ? undefined : v]));
}
