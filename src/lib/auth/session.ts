import "server-only";
import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { ProfileRow } from "@/lib/db/types";
import type { PaidTier, SubscriptionTier } from "@/lib/domain/enums";
import { canUseFeature, meetsTier, subscriptionTierInEffect, upgradePath, type PaidFeature } from "@/lib/auth/entitlements";

/**
 * Identité et rôles — TOUJOURS résolus côté serveur.
 * Ces gardes améliorent l'UX et ferment les routes ; la base (RLS + GRANT par
 * colonne + fonctions SECURITY DEFINER) reste la barrière finale.
 */

export const getCurrentUserId = cache(async (): Promise<string | null> => {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims?.sub) return null;
  return data.claims.sub;
});

export const getCurrentProfile = cache(async (): Promise<ProfileRow | null> => {
  const userId = await getCurrentUserId();
  if (!userId) return null;
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("profiles")
    .select(
      "id, display_name, role, self_declared_level, effective_level, preferred_currency, timezone, subscription_tier, subscription_status, stripe_customer_id, stripe_subscription_id, created_at, onboarding_path, onboarding_chosen_at, express_quiz_score, express_quiz_at, email_alerts_opt_out, email_suppressed_at, email_suppression_reason, locale",
    )
    .eq("id", userId)
    .maybeSingle();
  if (error || !data) return null;
  return data as ProfileRow;
});

export interface SessionContext {
  userId: string;
  profile: ProfileRow;
}

/** Pages et server actions membres. */
export async function requireUser(nextPath = "/dashboard"): Promise<SessionContext> {
  const profile = await getCurrentProfile();
  if (!profile) redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  return { userId: profile.id, profile };
}

/** Espace admin : 404 pour ne pas révéler l'existence des routes. */
export async function requireAdmin(): Promise<SessionContext> {
  const ctx = await requireUser("/admin");
  if (ctx.profile.role !== "admin") notFound();
  return ctx;
}

/** Plan ouvert par l'abonnement (un abonnement résilié/impayé/en pause retombe sur « free »). */
export function effectiveTier(profile: Pick<ProfileRow, "subscription_tier" | "subscription_status">): SubscriptionTier {
  return subscriptionTierInEffect(profile);
}

/** Vrai si le compte atteint le plan demandé — l'admin n'est jamais bloqué. */
export function hasTier(profile: Pick<ProfileRow, "role" | "subscription_tier" | "subscription_status">, min: PaidTier): boolean {
  return meetsTier(profile, min);
}

/**
 * Garde centrale des fonctions payantes (pages ET server actions).
 * - Non connecté : /login?next=… (comme requireUser).
 * - Connecté sans droit : /upgrade?feature=…&next=… — écran d'offre accessible
 *   à tout membre connecté, qui ne rappelle jamais requireFeature : aucune boucle.
 * - Admin : toujours autorisé, même sans abonnement Stripe.
 * La base applique la même règle (has_paid_access + politiques RLS restrictives).
 */
export async function requireFeature(feature: PaidFeature, nextPath: string): Promise<SessionContext> {
  const ctx = await requireUser(nextPath);
  if (!canUseFeature(ctx.profile, feature)) redirect(upgradePath(feature, nextPath));
  return ctx;
}

/**
 * Lecture du journal : abonné → accès complet ; ancien abonné (ou membre gratuit) qui a
 * encore des lignes → LECTURE SEULE ; sinon → écran d'offre.
 * Le décompte passe par la RLS (le membre ne compte que ses propres lignes) ; l'écriture
 * reste fermée en base (politiques journal_paid_insert / journal_paid_update).
 */
export const hasOwnJournalEntries = cache(async (): Promise<boolean> => {
  const supabase = await createSupabaseServerClient();
  const { count, error } = await supabase.from("investment_journal_entries").select("id", { count: "exact", head: true });
  if (error) return false;
  return (count ?? 0) > 0;
});

export async function requireJournalRead(nextPath: string): Promise<SessionContext & { readOnly: boolean }> {
  const ctx = await requireUser(nextPath);
  if (canUseFeature(ctx.profile, "journal")) return { ...ctx, readOnly: false };
  if (await hasOwnJournalEntries()) return { ...ctx, readOnly: true };
  redirect(upgradePath("journal", nextPath));
}

/** Variante par plan minimal (fonctions futures réservées à Pro, par exemple). */
export async function requireTier(min: PaidTier, nextPath = "/account"): Promise<SessionContext> {
  const ctx = await requireUser(nextPath);
  if (!meetsTier(ctx.profile, min)) redirect(upgradePath(undefined, nextPath));
  return ctx;
}

/** Pour les server actions : pas de redirection, un refus explicite. */
export async function checkFeature(feature: PaidFeature): Promise<{ ok: true; ctx: SessionContext } | { ok: false; reason: "auth" | "plan" }> {
  const profile = await getCurrentProfile();
  if (!profile) return { ok: false, reason: "auth" };
  if (!canUseFeature(profile, feature)) return { ok: false, reason: "plan" };
  return { ok: true, ctx: { userId: profile.id, profile } };
}
