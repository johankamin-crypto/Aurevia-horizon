/** N'autorise que des chemins internes (bloque //evil.com, /\evil.com, schémas, etc.). */
export function safeNextPath(next: string | null | undefined, fallback = "/dashboard"): string {
  if (!next || typeof next !== "string") return fallback;
  if (!next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return fallback;
  if (/[\r\n\t]/.test(next) || next.length > 500) return fallback;
  return next;
}
