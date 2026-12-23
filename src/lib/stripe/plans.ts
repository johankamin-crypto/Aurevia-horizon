import "server-only";
import { optionalServerEnv, requireServerEnv } from "@/lib/env.server";
import type { PaidTier } from "@/lib/domain/enums";

export type BillingInterval = "monthly" | "yearly";

/** Prix Stripe -> plan : mapping fait UNIQUEMENT côté serveur. */
/**
 * Offre unique (9,99 €/mois ou 119,88 €/an TTC) : le plan interne est `investor`.
 * `pro` reste reconnu en lecture (anciens abonnements), mais ne se vend plus.
 */
export function priceIdFor(_tier: PaidTier, interval: BillingInterval): string {
  return interval === "yearly"
    ? requireServerEnv("STRIPE_PRICE_INVESTOR_YEARLY")
    : requireServerEnv("STRIPE_PRICE_INVESTOR_MONTHLY");
}

export function tierForPriceId(priceId: string | null | undefined): PaidTier | null {
  if (!priceId) return null;
  const map: Array<[string | undefined, PaidTier]> = [
    [optionalServerEnv("STRIPE_PRICE_INVESTOR_MONTHLY"), "investor"],
    [optionalServerEnv("STRIPE_PRICE_INVESTOR_YEARLY"), "investor"],
    [optionalServerEnv("STRIPE_PRICE_PRO_MONTHLY"), "pro"],
    [optionalServerEnv("STRIPE_PRICE_PRO_YEARLY"), "pro"],
  ];
  return map.find(([id]) => id === priceId)?.[1] ?? null;
}
