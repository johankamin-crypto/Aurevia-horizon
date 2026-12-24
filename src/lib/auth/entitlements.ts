/**
 * Droits d'accès par fonctionnalité — module PUR (testable sans Next ni Supabase).
 *
 * Règle unique, miroir exact de public.profile_has_paid_access() (migration 006) :
 *   - admin : accès complet, sans abonnement Stripe (jamais bloqué) ;
 *   - investor / pro avec statut active, trialing ou past_due : accès payant ;
 *   - tout le reste (free, canceled, unpaid, paused, incomplete…) : plan gratuit.
 *
 * Les 8 COURS DE BASE (cours, quiz, progression, glossaire, onboarding) n'apparaissent
 * volontairement dans aucune liste : ils sont gratuits pour tous, en permanence.
 * La formation intensive (24 cours) est, elle, réservée aux abonnés (migration 013).
 */
import { ENTITLED_STATUSES, type PaidTier, type Role, type SubscriptionStatus, type SubscriptionTier } from "../domain/enums.ts";

export interface EntitlementProfile {
  role: Role;
  subscription_tier: SubscriptionTier;
  subscription_status: SubscriptionStatus;
}

export const PAID_FEATURES = {
  catalog_advanced: { minTier: "investor", label: "Filtres avancés et recherche du catalogue" },
  asset_dossier: { minTier: "investor", label: "Dossiers complets des fiches (niveau 2)" },
  journal: { minTier: "investor", label: "Journal d'investissement et révisions mensuelles" },
  overlap: { minTier: "investor", label: "Vérificateur de chevauchement des ETF" },
  alerts: { minTier: "investor", label: "Alertes et rituel mensuel par e-mail" },
  intensive_program: { minTier: "investor", label: "Formation intensive : 24 cours, un par semaine, avec quiz" },
} as const satisfies Record<string, { minTier: PaidTier; label: string }>;

export type PaidFeature = keyof typeof PAID_FEATURES;

export function isPaidFeature(value: unknown): value is PaidFeature {
  return typeof value === "string" && Object.prototype.hasOwnProperty.call(PAID_FEATURES, value);
}

const TIER_RANK: Record<SubscriptionTier, number> = { free: 0, investor: 1, pro: 2 };

/** Plan effectivement ouvert par l'abonnement (hors rôle admin). */
export function subscriptionTierInEffect(p: Pick<EntitlementProfile, "subscription_tier" | "subscription_status">): SubscriptionTier {
  return ENTITLED_STATUSES.includes(p.subscription_status) ? p.subscription_tier : "free";
}

export function hasPaidAccess(p: EntitlementProfile): boolean {
  return p.role === "admin" || subscriptionTierInEffect(p) !== "free";
}

export function meetsTier(p: EntitlementProfile, min: PaidTier): boolean {
  if (p.role === "admin") return true;
  return TIER_RANK[subscriptionTierInEffect(p)] >= TIER_RANK[min];
}

export function canUseFeature(p: EntitlementProfile, feature: PaidFeature): boolean {
  return meetsTier(p, PAID_FEATURES[feature].minTier);
}

export type AccessSituation =
  | "admin"
  | "paid"
  | "paid_past_due"
  | "free_never_subscribed"
  | "free_subscription_ended";

/** Situation affichée sur /account et /upgrade (sans jamais bloquer la formation). */
export function accessSituation(p: EntitlementProfile & { stripe_subscription_id?: string | null; stripe_customer_id?: string | null }): AccessSituation {
  if (p.role === "admin") return "admin";
  if (subscriptionTierInEffect(p) !== "free") return p.subscription_status === "past_due" ? "paid_past_due" : "paid";
  const hadSubscription = ["canceled", "unpaid", "paused", "incomplete_expired"].includes(p.subscription_status) || Boolean(p.stripe_subscription_id);
  return hadSubscription ? "free_subscription_ended" : "free_never_subscribed";
}

/** URL de l'écran d'offre : jamais une route payante (pas de boucle possible). */
export function upgradePath(feature?: PaidFeature, next?: string): string {
  const params = new URLSearchParams();
  if (feature) params.set("feature", feature);
  if (next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/upgrade")) params.set("next", next);
  const qs = params.toString();
  return qs ? `/upgrade?${qs}` : "/upgrade";
}
