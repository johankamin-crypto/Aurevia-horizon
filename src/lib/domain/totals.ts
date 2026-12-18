import { CURRENCIES, type Currency } from "./enums.ts";
import { toFiniteNumber } from "./money.ts";

export interface CurrencyTotal {
  currency: Currency;
  monthly: number;
  annual: number;
  lines: number;
}

/**
 * Totaux par devise. AUCUNE addition entre devises : une clé = une devise.
 * Calcul en centimes entiers pour éviter les erreurs d'arrondi flottant.
 * (La page utilise la fonction SQL my_journal_totals() ; cette version pure
 *  sert aux tests et aux futurs exports.)
 */
export function totalsByCurrency(
  entries: ReadonlyArray<{ monthly_amount: unknown; monthly_currency: Currency; is_active: boolean }>,
): CurrencyTotal[] {
  const cents = new Map<Currency, { sum: number; lines: number }>();
  for (const e of entries) {
    if (!e.is_active) continue;
    const amount = toFiniteNumber(e.monthly_amount);
    if (amount === null) continue;
    const acc = cents.get(e.monthly_currency) ?? { sum: 0, lines: 0 };
    acc.sum += Math.round(amount * 100);
    acc.lines += 1;
    cents.set(e.monthly_currency, acc);
  }
  return CURRENCIES.filter((c) => cents.has(c)).map((currency) => {
    const { sum, lines } = cents.get(currency)!;
    return { currency, monthly: sum / 100, annual: (sum * 12) / 100, lines };
  });
}
