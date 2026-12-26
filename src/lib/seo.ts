/**
 * Référencement — module PUR (testé).
 *
 * Indexation : autorisée UNIQUEMENT sur le domaine définitif. Tant que l'adresse
 * publique est une préproduction (*.vercel.app, localhost, adresse IP), les
 * moteurs reçoivent « noindex » et un robots.txt fermé : aucune page de test
 * ne peut se retrouver dans Google. Le basculement est automatique le jour où
 * NEXT_PUBLIC_APP_URL pointe vers le domaine définitif.
 */

export const SITE_NAME = "Aurevia Horizon";

/** Pages publiques (accessibles sans compte) proposées aux moteurs de recherche. */
export const PUBLIC_PATHS = ["/", "/glossaire", "/mentions-legales", "/cgv", "/confidentialite"] as const;

/** Espaces privés ou techniques jamais proposés aux moteurs. */
export const PRIVATE_PREFIXES = [
  "/admin",
  "/api",
  "/auth",
  "/account",
  "/dashboard",
  "/portefeuilles",
  "/assets",
  "/desabonnement",
  "/formation",
  "/guide",
  "/immobilier",
  "/journal",
  "/learn",
  "/login",
  "/onboarding",
  "/overlap",
  "/questionnaire",
  "/upgrade",
] as const;

export function siteUrl(appUrl: string): URL {
  try {
    return new URL(appUrl);
  } catch {
    return new URL("http://localhost:3000");
  }
}

/** Vrai seulement pour un domaine définitif en https (jamais une préproduction). */
export function isIndexableHost(appUrl: string): boolean {
  const url = siteUrl(appUrl);
  if (url.protocol !== "https:") return false;
  const host = url.hostname.toLowerCase();
  if (host === "localhost" || host.endsWith(".localhost")) return false;
  if (host.endsWith(".vercel.app")) return false;
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.includes(":")) return false;
  return host === "horizon.aureviabuild.fr" && !url.port;
}

/** Adresse absolue d'une page publique. */
export function absoluteUrl(appUrl: string, path: string): string {
  return new URL(path, siteUrl(appUrl)).toString();
}

/** Description courte pour les moteurs (≈ 160 caractères), coupée sur un mot et terminée par « … ». */
export function metaDescription(text: string, max = 160): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).replace(/[\s,;:.\-–—(]+$/, "")}…`;
}

/** Image d'aperçu commune (src/app/opengraph-image.tsx), 1200 × 630. */
export const OG_IMAGE = { url: "/opengraph-image", width: 1200, height: 630 } as const;

/**
 * Aperçu de partage d'une page publique. Une page qui définit son propre
 * « openGraph » remplace celui de la racine : l'image doit donc être répétée ici.
 */
/** Code de langue Open Graph de chaque interface. */
export const OG_LOCALE = { fr: "fr_FR", en: "en_GB", es: "es_ES" } as const;

export function pageSocial(title: string, description: string, path: string, locale: keyof typeof OG_LOCALE) {
  return {
    alternates: { canonical: path },
    openGraph: { type: "website" as const, siteName: SITE_NAME, locale: OG_LOCALE[locale], title, description, url: path, images: [OG_IMAGE] },
    twitter: { card: "summary_large_image" as const, title, description, images: [OG_IMAGE.url] },
  };
}
