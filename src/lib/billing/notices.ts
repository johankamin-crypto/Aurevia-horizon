import "server-only";
import type Stripe from "stripe";
import { optionalServerEnv } from "@/lib/env.server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getStripe } from "@/lib/stripe/server";
import { captureWarning } from "@/lib/connectors/monitoring";
import { cancellationInfo, renewalReminderDue, renewalReminderRange } from "./rules";

/**
 * E-mails contractuels de l'abonnement : rappel de reconduction (art. L215-1)
 * et confirmation de résiliation (art. L215-1-1).
 *
 * INTERRUPTEUR : rien n'est mis en file tant que la variable serveur
 * BILLING_NOTICES_ENABLED n'est pas exactement « true ». Elle n'existe pas
 * encore dans Vercel : les deux e-mails sont donc désactivés.
 * Une fois en file, l'envoi passe par la tâche « alerts-dispatch » (Resend,
 * idempotent). Ces messages ne sont pas des alertes : ils partent même si le
 * membre a coupé les e-mails d'alerte ou est repassé au plan gratuit.
 */
export function billingNoticesEnabled(): boolean {
  return optionalServerEnv("BILLING_NOTICES_ENABLED") === "true";
}

export type NoticeOutcome = "disabled" | "not_cancelled" | "profile_not_found" | "created" | "skipped_duplicate";

const customerIdOf = (s: Stripe.Subscription) => (typeof s.customer === "string" ? s.customer : s.customer.id);

async function profileIdFor(subscription: Stripe.Subscription): Promise<string | null> {
  const db = createSupabaseAdminClient();
  const { data, error } = await db.from("profiles").select("id").eq("stripe_customer_id", customerIdOf(subscription)).maybeSingle();
  if (error) throw new Error(`profiles: ${error.message}`);
  return (data as { id: string } | null)?.id ?? null;
}

async function enqueue(userId: string, dedupKey: string, eventType: string, payload: Record<string, unknown>): Promise<"created" | "skipped_duplicate"> {
  const { data, error } = await createSupabaseAdminClient().rpc("enqueue_alert", {
    p_user_id: userId,
    p_dedup_key: dedupKey,
    p_event_type: eventType,
    p_channel: "email",
    p_payload: payload,
  });
  if (error) throw new Error(`enqueue_alert: ${error.message}`);
  return data === "created" ? "created" : "skipped_duplicate";
}

/**
 * Appelée par le webhook Stripe (customer.subscription.updated / deleted).
 * Relit l'abonnement chez Stripe ; une seule confirmation par demande de
 * résiliation (clé = abonnement + date de la demande).
 */
export async function queueCancellationConfirmation(subscriptionId: string): Promise<NoticeOutcome> {
  if (!billingNoticesEnabled()) return "disabled";
  const subscription = await getStripe().subscriptions.retrieve(subscriptionId);
  const info = cancellationInfo({
    status: subscription.status,
    cancel_at_period_end: subscription.cancel_at_period_end,
    cancel_at: subscription.cancel_at,
    canceled_at: subscription.canceled_at,
    ended_at: subscription.ended_at,
    periodEnd: subscription.items.data[0]?.current_period_end ?? null,
  });
  if (!info) return "not_cancelled";
  const userId = await profileIdFor(subscription);
  if (!userId) {
    captureWarning("Confirmation de résiliation : aucun profil pour ce client", { subscriptionId });
    return "profile_not_found";
  }
  return enqueue(userId, `cancellation_confirmation:${subscription.id}:${info.requestedAt}`, "cancellation_confirmation", {
    subscription_id: subscription.id,
    requested_at: info.requestedAt,
    effective_at: info.effectiveAt,
  });
}

/**
 * Montant réellement prévu par Stripe pour la prochaine échéance : aperçu de la
 * prochaine facture (lecture seule, rien n'est créé chez Stripe), remises, codes
 * promo et changements programmés compris. En cas d'échec : null, et le rappel
 * part sans montant plutôt qu'avec un prix catalogue peut-être faux.
 */
async function upcomingAmount(subscriptionId: string): Promise<{ cents: number; currency: string } | null> {
  try {
    const invoice = await getStripe().invoices.createPreview({ subscription: subscriptionId });
    if (!Number.isInteger(invoice.total) || invoice.total < 0 || !invoice.currency) return null;
    return { cents: invoice.total, currency: invoice.currency };
  } catch (error) {
    captureWarning("Rappel de reconduction : aperçu de facture Stripe indisponible, rappel sans montant", {
      subscriptionId,
      error: error instanceof Error ? error.message.slice(0, 200) : "unknown",
    });
    return null;
  }
}

/**
 * Tâche quotidienne « billing-notices » : met en file un rappel pour chaque
 * abonnement ANNUEL actif dont l'échéance tombe dans 32 à 85 jours.
 * Une seule fois par échéance (clé = abonnement + date d'échéance).
 */
export async function queueRenewalReminders(nowMs: number = Date.now()): Promise<{ scanned: number; created: number; duplicates: number; noProfile: number } | { skipped: "billing_notices_disabled" }> {
  if (!billingNoticesEnabled()) return { skipped: "billing_notices_disabled" };
  const stats = { scanned: 0, created: 0, duplicates: 0, noProfile: 0 };
  const list = getStripe().subscriptions.list({ status: "active", current_period_end: renewalReminderRange(nowMs), limit: 100 });
  for await (const subscription of list) {
    stats.scanned += 1;
    const item = subscription.items.data[0];
    const periodEnd = item?.current_period_end ?? null;
    const due = renewalReminderDue(
      {
        status: subscription.status,
        cancel_at_period_end: subscription.cancel_at_period_end,
        cancel_at: subscription.cancel_at,
        interval: item?.price?.recurring?.interval,
        periodEnd,
      },
      nowMs,
    );
    if (!due || !periodEnd) continue;
    const userId = await profileIdFor(subscription);
    if (!userId) {
      stats.noProfile += 1;
      continue;
    }
    const amount = await upcomingAmount(subscription.id);
    const outcome = await enqueue(userId, `renewal_reminder:${subscription.id}:${periodEnd}`, "renewal_reminder", {
      subscription_id: subscription.id,
      period_end: periodEnd,
      amount_cents: amount?.cents ?? null,
      currency: amount?.currency ?? null,
      amount_source: amount ? "upcoming_invoice" : null,
    });
    if (outcome === "created") stats.created += 1;
    else stats.duplicates += 1;
  }
  return stats;
}
