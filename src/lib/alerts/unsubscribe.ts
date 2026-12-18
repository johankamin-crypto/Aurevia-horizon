import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Jeton de désabonnement en un clic : HMAC-SHA256(secret, "unsub:v1:<user_id>").
 * Sans connexion, infalsifiable, propre à un membre. Le désabonnement ne coupe
 * que les e-mails d'alerte (récapitulatifs, briefs, événements).
 */
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function unsubscribeToken(userId: string, secret: string): string {
  return createHmac("sha256", secret).update(`unsub:v1:${userId}`).digest("base64url").slice(0, 32);
}

export function verifyUnsubscribeToken(userId: string | null, token: string | null, secret: string): boolean {
  if (!userId || !token || !UUID_RE.test(userId) || !/^[A-Za-z0-9_-]{32}$/.test(token)) return false;
  const expected = Buffer.from(unsubscribeToken(userId, secret));
  const given = Buffer.from(token);
  return expected.length === given.length && timingSafeEqual(expected, given);
}

/**
 * La langue (l) est ajoutée à la page de confirmation uniquement : elle n'entre pas
 * dans le jeton HMAC (une langue modifiée ne donne aucun droit supplémentaire).
 */
export function unsubscribeUrls(
  appUrl: string,
  userId: string,
  secret: string | undefined,
  locale?: string,
): { page: string; oneClick: string | null } {
  if (!secret) return { page: `${appUrl}/account`, oneClick: null }; // repli : gestion depuis le compte
  const q = `u=${encodeURIComponent(userId)}&t=${unsubscribeToken(userId, secret)}`;
  const lang = locale && /^(fr|en|es)$/.test(locale) ? `&l=${locale}` : "";
  return { page: `${appUrl}/desabonnement?${q}${lang}`, oneClick: `${appUrl}/api/email/unsubscribe?${q}${lang}` };
}
