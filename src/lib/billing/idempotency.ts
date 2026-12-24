/**
 * Clé anti-doublon pour la création d'une session de paiement Stripe (module PUR, testé) :
 * double-clic, deux onglets ou rafale => une seule session. Aucune donnée personnelle en clair.
 */
import { createHash } from "node:crypto";

export const CHECKOUT_IDEMPOTENCY_WINDOW_SECONDS = 120;

/**
 * Même membre + mêmes paramètres dans la même fenêtre de 2 minutes => même clé, donc Stripe
 * renvoie la MÊME session au lieu d'en créer plusieurs. Au-delà, une nouvelle session est créée
 * (une session expirée ou abandonnée ne bloque jamais un nouvel essai).
 */
export function checkoutIdempotencyKey(userId: string, params: Record<string, string | null>, nowMs: number = Date.now()): string {
  const bucket = Math.floor(nowMs / 1000 / CHECKOUT_IDEMPOTENCY_WINDOW_SECONDS);
  const canonical = JSON.stringify(Object.keys(params).sort().map((k) => [k, params[k]]));
  const digest = createHash("sha256").update(`${userId}|${canonical}|${bucket}`).digest("hex").slice(0, 40);
  return `ah-checkout-${digest}`;
}

