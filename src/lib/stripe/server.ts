import "server-only";
import Stripe from "stripe";
import { requireServerEnv } from "@/lib/env.server";

let stripe: Stripe | null = null;

/** Client Stripe serveur (clé secrète jamais exposée au navigateur). */
export function getStripe(): Stripe {
  if (stripe) return stripe;
  stripe = new Stripe(requireServerEnv("STRIPE_SECRET_KEY"), {
    maxNetworkRetries: 2,
    timeout: 15_000,
    appInfo: { name: "aurevia-horizon" },
  });
  return stripe;
}
