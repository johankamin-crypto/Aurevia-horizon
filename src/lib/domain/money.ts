import type { Currency } from "./enums.ts";

/** Repère INDICATIF non contractuel (parité fixe XOF/EUR). */
export const XOF_PER_EUR = 655.957;

export const EMPTY_VALUE = "—";

/** Convertit une valeur numérique venant de la base (number | string | null) sans jamais produire NaN. */
export function toFiniteNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : null;
}

/** Étiquette Intl par langue (fr par défaut) — dupliquée ici pour garder ce module sans dépendance. */
const TAGS: Record<string, string> = { fr: "fr-FR", en: "en-GB", es: "es-ES" };
const tagFor = (locale: string | undefined) => TAGS[locale ?? "fr"] ?? "fr-FR";

const formatters = new Map<string, Intl.NumberFormat>();
function formatterFor(currency: Currency, locale?: string): Intl.NumberFormat {
  const key = `${tagFor(locale)}:${currency}`;
  let f = formatters.get(key);
  if (!f) {
    f = new Intl.NumberFormat(tagFor(locale), {
      style: "currency",
      currency,
      // Le franc CFA ne s'affiche pas avec des centimes
      minimumFractionDigits: currency === "XOF" ? 0 : 2,
      maximumFractionDigits: currency === "XOF" ? 0 : 2,
    });
    formatters.set(key, f);
  }
  return f;
}

/** Affiche un montant ; renvoie « — » pour toute valeur manquante ou invalide. */
export function formatMoney(value: unknown, currency: Currency | null | undefined, locale?: string): string {
  const n = toFiniteNumber(value);
  if (n === null || !currency) return EMPTY_VALUE;
  return formatterFor(currency, locale).format(n);
}

/** Équivalent indicatif EUR -> XOF (affichage seulement, jamais stocké ni additionné). */
export function indicativeXofFromEur(eur: unknown, locale?: string): string {
  const n = toFiniteNumber(eur);
  if (n === null) return EMPTY_VALUE;
  return formatMoney(Math.round(n * XOF_PER_EUR), "XOF", locale);
}

const pctFormatters = new Map<string, Intl.NumberFormat>();

/** Pourcentage (« 0,2 % » en fr/es, « 0.2% » en en) ; « — » si absent/invalide. */
export function formatPct(value: unknown, locale?: string): string {
  const n = toFiniteNumber(value);
  if (n === null) return EMPTY_VALUE;
  const tag = tagFor(locale);
  let f = pctFormatters.get(tag);
  if (!f) {
    f = new Intl.NumberFormat(tag, { minimumFractionDigits: 0, maximumFractionDigits: 2 });
    pctFormatters.set(tag, f);
  }
  return locale === "en" ? `${f.format(n)}%` : `${f.format(n)} %`;
}

/** Nombre simple selon la langue (sans devise). */
export function formatNumber(value: unknown, locale?: string): string {
  const n = toFiniteNumber(value);
  return n === null ? EMPTY_VALUE : new Intl.NumberFormat(tagFor(locale)).format(n);
}

/** Équivalent indicatif XOF -> EUR (affichage seulement). */
export function indicativeEurFromXof(xof: unknown, locale?: string): string {
  const n = toFiniteNumber(xof);
  if (n === null) return EMPTY_VALUE;
  return formatMoney(n / XOF_PER_EUR, "EUR", locale);
}
