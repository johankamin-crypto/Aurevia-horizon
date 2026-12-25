import "server-only";
import Stripe from "stripe";
import { ConfigError, optionalServerEnv } from "@/lib/env.server";
import { keyMatchesMode, selectedStripeMode, stripeNames } from "./mode-policy";
import type { BillingMode } from "@/lib/billing/checkout-policy";

let stripe: Stripe | null = null;
let cachedMode: BillingMode | null = null;

export function configuredStripeMode(): BillingMode | null {
  return selectedStripeMode(optionalServerEnv("BILLING_CHECKOUT_MODE"), process.env.VERCEL_ENV, optionalServerEnv("BILLING_LIVE_ACTIVATED") === "true");
}

export function stripeKeyForMode(mode: BillingMode | null): string | undefined {
  if (!mode) return undefined;
  const key = optionalServerEnv(stripeNames[mode].key);
  return keyMatchesMode(key, mode) ? key : undefined;
}

export function configuredStripeWebhookSecret(): string | undefined {
  const mode = configuredStripeMode();
  return mode ? optionalServerEnv(stripeNames[mode].webhook) : undefined;
}

/** Client serveur. En live, aucune retombée possible sur une clé test. */
export function getStripe(): Stripe {
  const mode = configuredStripeMode();
  if (!mode) throw new ConfigError("BILLING_CHECKOUT_MODE");
  const key = stripeKeyForMode(mode);
  if (!key) throw new ConfigError(stripeNames[mode].key);
  if (stripe && cachedMode === mode) return stripe;
  stripe = new Stripe(key, {
    maxNetworkRetries: 2,
    timeout: 15_000,
    appInfo: { name: "aurevia-horizon" },
  });
  cachedMode = mode;
  return stripe;
}
