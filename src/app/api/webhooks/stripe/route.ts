import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { configuredStripeMode, configuredStripeWebhookSecret, getStripe } from "@/lib/stripe/server";
import { completedSubscriptionIsPaid, eventMatchesMode } from "@/lib/stripe/mode-policy";
import { syncSubscriptionFromStripe } from "@/lib/stripe/sync";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { captureError, captureWarning } from "@/lib/connectors/monitoring";
import { queueCancellationConfirmation } from "@/lib/billing/notices";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SUBSCRIPTION_EVENTS = new Set<Stripe.Event.Type>([
  "customer.subscription.created",
  "customer.subscription.updated",
  "customer.subscription.deleted",
  "customer.subscription.paused",
  "customer.subscription.resumed",
]);

/** Payload RÉDUIT stocké en base : aucune donnée de carte, d'adresse ni d'e-mail. */
function reducedPayload(event: Stripe.Event): Record<string, unknown> {
  const object = event.data.object as { id?: string; object?: string };
  return {
    id: event.id,
    type: event.type,
    created: event.created,
    livemode: event.livemode,
    api_version: event.api_version,
    object_type: object.object ?? null,
    object_id: object.id ?? null,
  };
}

async function handleEvent(event: Stripe.Event): Promise<"processed" | "ignored"> {
  if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
    const session = event.data.object as Stripe.Checkout.Session;
    if (!completedSubscriptionIsPaid(session) || !session.subscription) return "ignored";
    const subscriptionId = typeof session.subscription === "string" ? session.subscription : session.subscription.id;
    const outcome = await syncSubscriptionFromStripe(subscriptionId, session.client_reference_id);
    return outcome === "applied" ? "processed" : "ignored";
  }

  if (SUBSCRIPTION_EVENTS.has(event.type)) {
    const subscription = event.data.object as Stripe.Subscription;
    const outcome = await syncSubscriptionFromStripe(subscription.id);
    if (outcome === "profile_not_found") {
      captureWarning("Webhook Stripe : aucun profil pour ce client", { eventId: event.id, subscriptionId: subscription.id });
    }
    // Confirmation de résiliation (art. L215-1-1). Inactive tant que BILLING_NOTICES_ENABLED != "true" ;
    // si une mise en file échoue, demander une nouvelle livraison Stripe : la synchronisation est idempotente.
    if (event.type === "customer.subscription.updated" || event.type === "customer.subscription.deleted") {
      try {
        await queueCancellationConfirmation(subscription.id);
      } catch (error) {
        captureError(error, { route: "stripe-webhook", step: "cancellation_confirmation", eventId: event.id });
        throw error;
      }
    }
    return outcome === "applied" ? "processed" : "ignored";
  }

  // invoice.* etc. : l'état utile arrive via customer.subscription.updated
  return "ignored";
}

export async function POST(request: Request) {
  const mode = configuredStripeMode();
  const webhookSecret = configuredStripeWebhookSecret();
  if (!mode || !webhookSecret) {
    captureError(new Error("Stripe webhook non configuré pour le mode choisi"), { route: "stripe-webhook" });
    return NextResponse.json({ error: "not_configured" }, { status: 500 });
  }

  const signature = request.headers.get("stripe-signature");
  if (!signature) return NextResponse.json({ error: "missing_signature" }, { status: 400 });

  // Corps BRUT obligatoire pour la vérification de signature
  const rawBody = await request.text();

  let event: Stripe.Event;
  try {
    event = getStripe().webhooks.constructEvent(rawBody, signature, webhookSecret);
  } catch {
    // Pas de détail renvoyé : on ne donne aucune information à un attaquant
    return NextResponse.json({ error: "invalid_signature" }, { status: 400 });
  }

  if (!eventMatchesMode(event.livemode, mode)) return NextResponse.json({ error: "mode_mismatch" }, { status: 400 });

  const db = createSupabaseAdminClient();

  // 1. Réservation idempotente sur event.id
  const { data: claim, error: claimError } = await db.rpc("claim_billing_event", {
    p_provider_event_id: event.id,
    p_event_type: event.type,
    p_payload: reducedPayload(event),
  });
  if (claimError) {
    captureError(claimError, { route: "stripe-webhook", step: "claim", eventId: event.id });
    return NextResponse.json({ error: "storage_unavailable" }, { status: 500 }); // Stripe réessaiera
  }
  if (claim === "duplicate") return NextResponse.json({ received: true, duplicate: true });
  if (claim === "in_progress") {
    // Traitement concurrent en cours : code non-2xx => Stripe réessaiera plus tard
    return NextResponse.json({ error: "in_progress" }, { status: 409 });
  }

  // 2. Traitement
  try {
    const result = await handleEvent(event);
    const {error:finishError}=await db.rpc("finish_billing_event", { p_provider_event_id: event.id, p_status: result, p_error: null });
    if(finishError)throw finishError;
    return NextResponse.json({ received: true, result });
  } catch (error) {
    captureError(error, { route: "stripe-webhook", step: "handle", eventId: event.id, type: event.type });
    const {error:recordError}=await db.rpc("finish_billing_event", {
      p_provider_event_id: event.id,
      p_status: "failed",
      p_error: error instanceof Error ? error.message.slice(0, 500) : "unknown",
    });
    if(recordError)captureError(recordError,{route:"stripe-webhook",step:"finish_failed",eventId:event.id});
    return NextResponse.json({ error: "processing_failed" }, { status: 500 });
  }
}
