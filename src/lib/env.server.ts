import "server-only";

/**
 * Accès centralisé aux variables d'environnement SERVEUR.
 * - Lecture paresseuse : une clé Stripe manquante ne casse pas le Journal.
 * - `server-only` : toute importation depuis un composant client fait échouer le build.
 */

export class ConfigError extends Error {
  constructor(public readonly variable: string) {
    super(`Configuration manquante : ${variable}`);
    this.name = "ConfigError";
  }
}

type ServerEnvName =
  | "SUPABASE_SERVICE_ROLE_KEY"
  | "STRIPE_SECRET_KEY"
  | "STRIPE_WEBHOOK_SECRET"
  | "STRIPE_LIVE_SECRET_KEY"
  | "STRIPE_LIVE_WEBHOOK_SECRET"
  | "STRIPE_LIVE_PRICE_INVESTOR_MONTHLY"
  | "STRIPE_LIVE_PRICE_INVESTOR_YEARLY"
  | "BILLING_LIVE_ACTIVATED"
  | "WITHDRAWAL_REQUESTS_ENABLED"
  | "CRON_JOBS_ENABLED"
  | "STRIPE_PRICE_INVESTOR_MONTHLY"
  | "STRIPE_PRICE_PRO_MONTHLY"
  | "STRIPE_PRICE_INVESTOR_YEARLY"
  | "STRIPE_PRICE_INVESTOR_LEGACY"
  | "AI_FEATURES_ENABLED"
  | "AI_GUIDE_ROUTING_ENABLED"
  | "AI_REAL_ESTATE_SCAN_ENABLED"
  | "OUTBOUND_EMAIL_ENABLED"
  | "PUBLIC_SIGNUP_ENABLED"
  | "PUBLIC_INDEXING_ENABLED"
  | "BILLING_NOTICES_ENABLED"
  | "BILLING_CHECKOUT_ENABLED"
  | "BILLING_CHECKOUT_MODE"
  | "STRIPE_PRICE_PRO_YEARLY"
  | "EMAIL_PROVIDER"
  | "RESEND_API_KEY"
  | "EMAIL_FROM"
  | "EMAIL_WEBHOOK_SECRET"
  | "EMAIL_UNSUBSCRIBE_SECRET"
  | "ALERTS_BATCH_SIZE"
  | "ALERTS_RATE_PER_SECOND"
  | "UPSTASH_REDIS_REST_URL"
  | "UPSTASH_REDIS_REST_TOKEN"
  | "CRON_SECRET"
  | "MARKET_RESEARCH_ENABLED"
  | "MARKET_RESEARCH_CONTACT"
  | "MARKET_QUOTES_ENABLED"
  | "MARKET_EU_ETF_LICENSE_APPROVED"
  | "MARKET_EQUITIES_LICENSE_APPROVED"
  | "MARKET_BRVM_LICENSE_APPROVED"
  | "MARKET_EU_ETF_CADENCE"
  | "MARKET_EQUITIES_CADENCE"
  | "MARKET_BRVM_CADENCE"
  | "MARKET_EU_ETF_PROVIDER"
  | "MARKET_EU_ETF_API_KEY"
  | "MARKET_EQUITIES_PROVIDER"
  | "MARKET_EQUITIES_API_KEY"
  | "MARKET_BRVM_PROVIDER"
  | "MARKET_BRVM_API_KEY"
  | "SENTRY_DSN"
  | "SENTRY_ENVIRONMENT";

export function optionalServerEnv(name: ServerEnvName): string | undefined {
  const value = process.env[name];
  return value && value.trim() !== "" ? value.trim() : undefined;
}

export function requireServerEnv(name: ServerEnvName): string {
  const value = optionalServerEnv(name);
  if (!value) throw new ConfigError(name);
  return value;
}

export const isProduction = process.env.NODE_ENV === "production";

// Garde-fou : aucun secret ne doit être exposé via NEXT_PUBLIC_*
const FORBIDDEN_PUBLIC = /SERVICE_ROLE|SECRET|STRIPE_SK|WEBHOOK|API_KEY|TOKEN|DSN_AUTH/i;
for (const key of Object.keys(process.env)) {
  if (key.startsWith("NEXT_PUBLIC_") && FORBIDDEN_PUBLIC.test(key)) {
    throw new Error(`Variable publique suspecte (secret exposé au navigateur ?) : ${key}`);
  }
}
