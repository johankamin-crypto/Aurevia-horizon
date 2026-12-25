import type { BillingMode } from "../billing/checkout-policy.ts";

/** Le mode réel n'est jamais choisi par le préfixe d'une clé ou par un frontend. */
export function selectedStripeMode(mode: string | undefined, deployment: string | undefined, liveActivated: boolean): BillingMode | null {
  if (mode === "test") return "test";
  if (mode === "live" && deployment === "production" && liveActivated) return "live";
  return null;
}

export const stripeNames = {
 test: {key:"STRIPE_SECRET_KEY", webhook:"STRIPE_WEBHOOK_SECRET", monthly:"STRIPE_PRICE_INVESTOR_MONTHLY", yearly:"STRIPE_PRICE_INVESTOR_YEARLY"},
 live: {key:"STRIPE_LIVE_SECRET_KEY", webhook:"STRIPE_LIVE_WEBHOOK_SECRET", monthly:"STRIPE_LIVE_PRICE_INVESTOR_MONTHLY", yearly:"STRIPE_LIVE_PRICE_INVESTOR_YEARLY"},
} as const;

export function keyMatchesMode(key: string | undefined, mode: BillingMode): boolean {
  return !!key && (mode === "live" ? /^(sk|rk)_live_/.test(key) : /^(sk|rk)_test_/.test(key));
}

export function eventMatchesMode(livemode: boolean, mode: BillingMode | null): boolean {
  return mode !== null && livemode === (mode === "live");
}

/** La page de succès et un Checkout asynchrone impayé n'ouvrent aucun droit. */
export function completedSubscriptionIsPaid(session: {mode?: string | null; subscription?: unknown; payment_status?: string | null}): boolean {
  return session.mode === "subscription" && !!session.subscription && (session.payment_status === "paid" || session.payment_status === "no_payment_required");
}
