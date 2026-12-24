/**
 * Synthèse FACTUELLE des déclarations du membre, transmise au guide (module PUR, testé).
 *
 *   - uniquement des chiffres déclarés et des noms de fiches du catalogue : JAMAIS la thèse
 *     personnelle ni le critère de révision (texte libre du membre, non transmis à l'IA) ;
 *   - totaux par enveloppe et par devise, jamais additionnés d'une devise à l'autre ;
 *   - repère XOF en euros marqué « indicatif », jamais ajouté aux euros ;
 *   - aucune appréciation : ce bloc décrit, il ne juge pas.
 */
import type { AccountWrapper, Currency, Horizon } from "../domain/enums.ts";
import { summarizeJournal, type CurrencyTotal } from "../dashboard/summary.ts";

export interface FactsEntry {
  account_wrapper: AccountWrapper;
  monthly_amount: number | string;
  monthly_currency: Currency;
  is_active: boolean;
  horizon: Horizon;
  assets: { name: string; ticker: string | null } | null;
}

export interface FactsInput {
  entries: readonly FactsEntry[];
  /** Mois de la dernière note de révision (AAAA-MM-01), ou null. */
  lastReviewMonth: string | null;
}

const WRAPPER_LABEL: Record<AccountWrapper, string> = { pea: "PEA", cto: "CTO", brvm_sgi: "BRVM", other: "Autre" };
const HORIZON_LABEL: Record<Horizon, string> = { long: "long terme", medium: "moyen terme", short: "court terme" };
const MAX_NAMES = 15;

/** Montant lisible et stable (indépendant de la langue) : « 1234.50 EUR », « 65596 XOF ». */
function amount(n: number, currency: Currency): string {
  return `${currency === "XOF" ? Math.round(n).toString() : n.toFixed(2)} ${currency}`;
}

function totalLine(t: CurrencyTotal): string {
  const base = `${amount(t.monthly, t.currency)} par mois (${amount(t.annual, t.currency)} par an), ${t.lines} ligne(s)`;
  return t.indicativeEur ? `${base} ; repère indicatif ≈ ${amount(t.indicativeEur.monthly, "EUR")} par mois, non additionné aux euros` : base;
}

/** Bloc de faits, ou null si le membre n'a aucune ligne active. */
export function buildPortfolioFacts(input: FactsInput): string | null {
  const active = input.entries.filter((e) => e.is_active);
  const summary = summarizeJournal(input.entries);
  if (summary.activeLines === 0) return null;

  const lines: string[] = [
    "Versements mensuels DÉCLARÉS par le membre dans son journal (intentions, pas des positions réelles ni une valeur de portefeuille). Totaux séparés par devise, jamais additionnés entre devises.",
  ];
  for (const w of summary.wrappers) {
    lines.push(`- ${WRAPPER_LABEL[w.wrapper]} : ${w.totals.map(totalLine).join(" | ")}`);
  }
  lines.push(`- Toutes enveloppes, par devise : ${summary.byCurrency.map(totalLine).join(" | ")}`);

  const horizons = (["long", "medium", "short"] as const)
    .map((h) => [h, active.filter((e) => e.horizon === h).length] as const)
    .filter(([, n]) => n > 0)
    .map(([h, n]) => `${HORIZON_LABEL[h]} : ${n}`);
  if (horizons.length) lines.push(`- Horizons déclarés : ${horizons.join(", ")}`);

  const names = [...new Set(active.map((e) => (e.assets ? (e.assets.ticker ? `${e.assets.name} (${e.assets.ticker})` : e.assets.name) : null)).filter(Boolean))];
  if (names.length) {
    const shown = names.slice(0, MAX_NAMES).join(" ; ");
    lines.push(`- Fiches suivies : ${shown}${names.length > MAX_NAMES ? ` ; et ${names.length - MAX_NAMES} autre(s)` : ""}`);
  }
  if (summary.archivedLines) lines.push(`- Lignes archivées (non comptées) : ${summary.archivedLines}`);
  lines.push(`- Dernière note de révision : ${input.lastReviewMonth ? input.lastReviewMonth.slice(0, 7) : "aucune"}`);
  return lines.join("\n");
}
