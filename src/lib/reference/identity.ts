/** Identity keys use official security identifiers, never names or prices. */
export type Identity = { market: string; isin: string | null; ticker: string | null };
export const REFERENCE_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const validReferenceId = (id: unknown): id is string => typeof id === "string" && REFERENCE_UUID.test(id);

export function identityKey(row: Identity): string | null {
  const isin = row.isin?.trim().toUpperCase();
  if (isin) return "isin:" + isin;
  const ticker = row.ticker?.trim().toUpperCase();
  return ticker ? row.market + ":" + ticker : null;
}

/** Never merge distinct known ISINs, even when a symbol has been reused. */
export function sameIdentity(reference: Identity, asset: Identity): boolean {
  if (reference.market !== asset.market) return false;
  if (reference.isin) return reference.isin === asset.isin;
  return Boolean(reference.ticker && reference.ticker === asset.ticker);
}

export function referenceHref(id: string): string {
  return `/assets/etf/${id}`;
}

export function uniqueVenues(venues: readonly string[], primary: string): string[] {
  return [...new Set([primary, ...venues].filter((v) => /^[A-Z0-9]{4}$/.test(v)))];
}

/** No search syntax reaches PostgREST; allow a single character for official tickers. */
export function sanitizeReferenceQuery(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const clean = raw.normalize("NFC").replace(/[^\p{L}\p{N} .\-]/gu, " ").replace(/\s+/g, " ").trim().slice(0, 40).trim();
  return clean || null;
}

export function safeOfficialUrl(raw: string | null, hosts: readonly string[], fallback: string): string {
  try {
    const url = new URL(raw ?? "");
    if (url.protocol === "https:" && hosts.includes(url.hostname) && !url.username && !url.password) return url.href;
  } catch { /* malformed or missing source: official landing page */ }
  return fallback;
}
