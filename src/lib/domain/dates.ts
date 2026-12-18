/** Dates dans le fuseau du profil (jamais celui du serveur). */

function partsInTimeZone(date: Date, timeZone: string): { year: number; month: number; day: number } {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  return { year: get("year"), month: get("month"), day: get("day") };
}

export function isValidTimeZone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

/** Premier jour du mois courant dans le fuseau donné, format YYYY-MM-01. */
export function currentPeriodMonth(timeZone: string, now: Date = new Date()): string {
  const { year, month } = partsInTimeZone(now, isValidTimeZone(timeZone) ? timeZone : "UTC");
  return `${year}-${String(month).padStart(2, "0")}-01`;
}

/** Prochaine date d'investissement (jour 1–28 : existe dans tous les mois, y compris février). */
export function nextInvestmentDate(dayOfMonth: number, timeZone: string, now: Date = new Date()): string {
  const day = Math.min(28, Math.max(1, Math.trunc(dayOfMonth)));
  const { year, month, day: today } = partsInTimeZone(now, isValidTimeZone(timeZone) ? timeZone : "UTC");
  let y = year;
  let m = month;
  if (today > day) {
    m += 1;
    if (m > 12) {
      m = 1;
      y += 1;
    }
  }
  return `${y}-${String(m).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

/** Normalise une saisie « YYYY-MM » ou « YYYY-MM-DD » en « YYYY-MM-01 », sinon null. */
export function normalizePeriodMonth(input: string): string | null {
  const match = /^(\d{4})-(\d{2})(?:-\d{2})?$/.exec(input.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  if (year < 2000 || year > 2100 || month < 1 || month > 12) return null;
  return `${year}-${String(month).padStart(2, "0")}-01`;
}

const DATE_TAGS: Record<string, string> = { fr: "fr-FR", en: "en-GB", es: "es-ES" };
const monthFormatters = new Map<string, Intl.DateTimeFormat>();
export function formatPeriodMonth(period: string | null | undefined, locale?: string): string {
  if (!period) return "—";
  const d = new Date(`${period.slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return "—";
  const tag = DATE_TAGS[locale ?? "fr"] ?? "fr-FR";
  let f = monthFormatters.get(tag);
  if (!f) {
    f = new Intl.DateTimeFormat(tag, { month: "long", year: "numeric", timeZone: "UTC" });
    monthFormatters.set(tag, f);
  }
  return f.format(d);
}

export function formatDateTime(iso: string | null | undefined, timeZone = "Europe/Paris", locale?: string): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat(DATE_TAGS[locale ?? "fr"] ?? "fr-FR", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: isValidTimeZone(timeZone) ? timeZone : "UTC",
  }).format(d);
}

/** Date ISO (AAAA-MM-JJ) -> « 30/11/2026 » (jj/mm/aaaa en fr, en-GB et es) ; « — » si absente/invalide. */
export function formatIsoDate(iso: string | null | undefined, _locale?: string): string {
  if (!iso || !/^\d{4}-\d{2}-\d{2}/.test(iso)) return "—";
  const [y, m, d] = iso.slice(0, 10).split("-");
  return `${d}/${m}/${y}`;
}

/** Nombre de jours écoulés depuis une date ISO (null si absente). */
export function daysSince(iso: string | null | undefined, now: Date = new Date()): number | null {
  if (!iso) return null;
  const t = Date.parse(`${iso.slice(0, 10)}T00:00:00Z`);
  return Number.isNaN(t) ? null : Math.floor((now.getTime() - t) / 86_400_000);
}
