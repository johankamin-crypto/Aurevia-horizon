/**
 * Tableau de bord — regroupement des versements mensuels DÉCLARÉS par enveloppe et par devise.
 * Module PUR (testé, sans Next ni Supabase).
 *
 * Règles non négociables :
 *   - les montants sont des intentions mensuelles déclarées, jamais une valeur de portefeuille ;
 *   - EUR, USD et XOF ne sont JAMAIS additionnés entre eux (aucun total « toutes devises ») ;
 *   - le PEA est un compte en euros : une ligne PEA dans une autre devise est écartée et comptée à part
 *     (la base l'interdit déjà : journal_pea_eur_chk) ;
 *   - pour le XOF, un équivalent en euros est fourni à titre INDICATIF (1 EUR = 655,957 XOF),
 *     marqué comme tel et jamais ajouté à un total en euros.
 */
import { ACCOUNT_WRAPPERS, CURRENCIES, type AccountWrapper, type Currency } from "../domain/enums.ts";
import { XOF_PER_EUR, toFiniteNumber } from "../domain/money.ts";

export interface SummaryInputRow {
  account_wrapper: AccountWrapper;
  monthly_amount: number | string;
  monthly_currency: Currency;
  is_active: boolean;
}

/** Repère indicatif d'un montant en XOF exprimé en euros : jamais additionné à un montant en euros. */
export interface IndicativeEur {
  indicative: true;
  monthly: number;
  annual: number;
}

export interface CurrencyTotal {
  currency: Currency;
  lines: number;
  monthly: number;
  annual: number;
  /** Présent uniquement pour le XOF. */
  indicativeEur?: IndicativeEur;
}

export interface WrapperSummary {
  wrapper: AccountWrapper;
  lines: number;
  /** Une entrée par devise présente, dans l'ordre EUR, USD, XOF. Jamais de total toutes devises. */
  totals: CurrencyTotal[];
}

export interface DashboardSummary {
  /** Enveloppes ayant au moins une ligne active, dans l'ordre PEA, CTO, BRVM, Autre. */
  wrappers: WrapperSummary[];
  /** Totaux par devise, toutes enveloppes confondues (toujours séparés par devise). */
  byCurrency: CurrencyTotal[];
  activeLines: number;
  archivedLines: number;
  /** Lignes écartées car incohérentes (PEA hors EUR, montant illisible). */
  skippedLines: number;
}

const toCents = (n: number) => Math.round(n * 100);
const fromCents = (c: number) => c / 100;
const round2 = (n: number) => Math.round(n * 100) / 100;

/** Équivalent INDICATIF en euros d'un montant en XOF (affichage seulement). */
export function indicativeEurFromXof(xof: number): number {
  return round2(xof / XOF_PER_EUR);
}

function currencyTotal(currency: Currency, cents: number, lines: number): CurrencyTotal {
  const monthly = fromCents(cents);
  const annual = fromCents(cents * 12);
  const total: CurrencyTotal = { currency, lines, monthly, annual };
  if (currency === "XOF") {
    total.indicativeEur = { indicative: true, monthly: indicativeEurFromXof(monthly), annual: indicativeEurFromXof(annual) };
  }
  return total;
}

type Bucket = Map<Currency, { cents: number; lines: number }>;

function bucketTotals(bucket: Bucket): CurrencyTotal[] {
  return CURRENCIES.filter((c) => bucket.has(c)).map((c) => {
    const b = bucket.get(c)!;
    return currencyTotal(c, b.cents, b.lines);
  });
}

function add(bucket: Bucket, currency: Currency, cents: number) {
  const b = bucket.get(currency) ?? { cents: 0, lines: 0 };
  b.cents += cents;
  b.lines += 1;
  bucket.set(currency, b);
}

export function summarizeJournal(rows: readonly SummaryInputRow[]): DashboardSummary {
  const perWrapper = new Map<AccountWrapper, Bucket>();
  const all: Bucket = new Map();
  let activeLines = 0;
  let archivedLines = 0;
  let skippedLines = 0;

  for (const row of rows) {
    if (!ACCOUNT_WRAPPERS.includes(row.account_wrapper) || !CURRENCIES.includes(row.monthly_currency)) {
      skippedLines += 1;
      continue;
    }
    if (!row.is_active) {
      archivedLines += 1;
      continue;
    }
    const amount = toFiniteNumber(row.monthly_amount);
    if (amount === null || amount <= 0 || (row.account_wrapper === "pea" && row.monthly_currency !== "EUR")) {
      skippedLines += 1;
      continue;
    }
    const cents = toCents(amount);
    const bucket = perWrapper.get(row.account_wrapper) ?? new Map();
    add(bucket, row.monthly_currency, cents);
    perWrapper.set(row.account_wrapper, bucket);
    add(all, row.monthly_currency, cents);
    activeLines += 1;
  }

  const wrappers = ACCOUNT_WRAPPERS.filter((w) => perWrapper.has(w)).map((w) => {
    const totals = bucketTotals(perWrapper.get(w)!);
    return { wrapper: w, lines: totals.reduce((n, t) => n + t.lines, 0), totals };
  });

  return { wrappers, byCurrency: bucketTotals(all), activeLines, archivedLines, skippedLines };
}
