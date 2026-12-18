import "server-only";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { captureWarning } from "@/lib/connectors/monitoring";
import { getStripe } from "./server";
import { tierForPriceId } from "./plans";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type SyncOutcome = "applied" | "profile_not_found" | "ignored_stale_subscription";

/**
 * Synchronise un abonnement en RELISANT son état courant depuis l'API Stripe
 * (et non depuis le payload de l'événement) : un événement reçu en retard ou
 * dans le désordre ne peut donc pas réappliquer un état périmé.
 * La décision finale (anti-écrasement par un ancien abonnement, rôle admin
 * préservé) est prise en base par apply_stripe_subscription(), sous verrou.
 */
export async function syncSubscriptionFromStripe(subscriptionId: string, userHint?: string | null): Promise<SyncOutcome> {
  const subscription = await getStripe().subscriptions.retrieve(subscriptionId);

  const customerId = typeof subscription.customer === "string" ? subscription.customer : subscription.customer.id;
  const priceId = subscription.items.data[0]?.price?.id ?? null;
  const paidTier = tierForPriceId(priceId);

  if (!paidTier && ["active", "trialing", "past_due"].includes(subscription.status)) {
    captureWarning("Prix Stripe inconnu : l'abonnement est traité comme « free »", { subscriptionId, priceId });
  }

  const hintCandidate = userHint ?? subscription.metadata?.supabase_user_id ?? null;
  const hint = hintCandidate && UUID_RE.test(hintCandidate) ? hintCandidate : null;

  const { data, error } = await createSupabaseAdminClient().rpc("apply_stripe_subscription", {
    p_customer_id: customerId,
    p_subscription_id: subscription.id,
    p_status: subscription.status,
    p_tier: paidTier ?? "free",
    p_user_hint: hint,
  });

  if (error) throw new Error(`apply_stripe_subscription: ${error.message}`);
  return data as SyncOutcome;
}
