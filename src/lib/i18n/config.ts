/**
 * Socle multilingue — module PUR (testable sans Next).
 * Ordre de résolution de la langue :
 *   1. profil (profiles.locale) — choix explicite du membre, sert aussi aux e-mails ;
 *   2. cookie ah_locale — choix fait avant connexion ;
 *   3. en-tête Accept-Language du navigateur ;
 *   4. repli : fr.
 */
export const LOCALES = ["fr", "en", "es"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "fr";
export const LOCALE_COOKIE = "ah_locale";

/** Étiquette Intl par langue (dates et montants). */
export const INTL_TAG: Record<Locale, string> = { fr: "fr-FR", en: "en-GB", es: "es-ES" };

/** Nom de chaque langue dans sa propre langue (sélecteur). */
export const LOCALE_NAMES: Record<Locale, string> = { fr: "Français", en: "English", es: "Español" };

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (LOCALES as readonly string[]).includes(value);
}

/** Première langue prise en charge dans un en-tête Accept-Language (pondérations q respectées). */
export function parseAcceptLanguage(header: string | null | undefined): Locale | null {
  if (!header || header.length > 500) return null;
  const ranked = header
    .split(",")
    .map((part, index) => {
      const [tag = "", ...params] = part.trim().split(";");
      const qParam = params.map((p) => p.trim()).find((p) => p.startsWith("q="));
      const q = qParam ? Number(qParam.slice(2)) : 1;
      return { primary: tag.toLowerCase().split("-")[0] ?? "", q: Number.isFinite(q) ? q : 0, index };
    })
    .filter((x) => x.q > 0)
    .sort((a, b) => b.q - a.q || a.index - b.index);
  for (const r of ranked) if (isLocale(r.primary)) return r.primary;
  return null;
}

export type LocaleSource = "profile" | "cookie" | "header" | "default";

export function resolveLocale(input: {
  profileLocale?: string | null;
  cookie?: string | null;
  acceptLanguage?: string | null;
}): { locale: Locale; source: LocaleSource } {
  if (isLocale(input.profileLocale)) return { locale: input.profileLocale, source: "profile" };
  if (isLocale(input.cookie)) return { locale: input.cookie, source: "cookie" };
  const fromHeader = parseAcceptLanguage(input.acceptLanguage);
  if (fromHeader) return { locale: fromHeader, source: "header" };
  return { locale: DEFAULT_LOCALE, source: "default" };
}

/** Remplace {nom} par la valeur correspondante ; une variable absente reste visible (jamais « undefined »). */
export function fmt(template: string, vars: Record<string, string | number> = {}): string {
  return template.replace(/\{(\w+)\}/g, (whole, key: string) => (key in vars ? String(vars[key]) : whole));
}

/** Singulier / pluriel (règle commune fr, en, es pour nos usages : 0 et 1 au singulier en fr uniquement). */
export function plural(locale: Locale, n: number, one: string, other: string): string {
  const singular = locale === "fr" ? Math.abs(n) < 2 : Math.abs(n) === 1;
  return fmt(singular ? one : other, { n });
}
