"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { effectiveTier, requireUser } from "@/lib/auth/session";
import { safeNextPath } from "@/lib/safe-redirect";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getStripe } from "@/lib/stripe/server";
import { priceIdFor } from "@/lib/stripe/plans";
import { publicEnv } from "@/lib/env.public";
import { ConfigError } from "@/lib/env.server";
import { rateLimit } from "@/lib/connectors/rate-limit";
import { checkoutIdempotencyKey } from "@/lib/billing/idempotency";
import { captureError } from "@/lib/connectors/monitoring";
import { userMessageForDbError } from "@/lib/db/errors";
import { fieldErrors, profileSettingsSchema } from "@/lib/domain/schemas";
import { formToObject, type ActionState } from "@/lib/actions";
import type { ProfileRow } from "@/lib/db/types";

const checkoutSchema = z.object({
  // Offre unique : tout autre plan reçu est refusé
  tier: z.literal("investor").default("investor"),
  interval: z.enum(["monthly", "yearly"]).default("monthly"),
  // Écran d'origine (retour après Stripe) et page à rouvrir ensuite — liste blanche + chemin interne
  origin: z.enum(["account", "upgrade"]).default("account"),
  next: z.string().max(500).optional(),
});

/** Crée (une seule fois) le client Stripe et l'enregistre côté serveur (service role). */
async function ensureStripeCustomer(profile: ProfileRow): Promise<string> {
  if (profile.stripe_customer_id) return profile.stripe_customer_id;

  const supabase = await createSupabaseServerClient();
  const { data: userData } = await supabase.auth.getUser();
  const stripe = getStripe();
  const customer = await stripe.customers.create(
    { email: userData.user?.email ?? undefined, metadata: { supabase_user_id: profile.id } },
    { idempotencyKey: `ah-customer-${profile.id}` }, // double-clic / deux onglets => un seul client
  );

  const admin = createSupabaseAdminClient();
  const { data } = await admin
    .from("profiles")
    .update({ stripe_customer_id: customer.id })
    .eq("id", profile.id)
    .is("stripe_customer_id", null)
    .select("stripe_customer_id");
  if (data && data.length === 1) return customer.id;

  // Course perdue : un autre appel a déjà enregistré un client
  const { data: fresh } = await admin.from("profiles").select("stripe_customer_id").eq("id", profile.id).single();
  return (fresh?.stripe_customer_id as string | null) ?? customer.id;
}

export async function startCheckout(formData: FormData): Promise<void> {
  const { profile } = await requireUser("/account");
  const parsed = checkoutSchema.safeParse(formToObject(formData));
  if (!parsed.success) redirect("/account?billing=invalid");
  const { tier, interval, origin } = parsed.data;
  const next = parsed.data.next ? safeNextPath(parsed.data.next, "/learn") : null;
  // Jamais de retour vers /upgrade lui-même (pas de boucle)
  const nextParam = next && !next.startsWith("/upgrade") ? `&next=${encodeURIComponent(next)}` : "";
  const base = origin === "upgrade" ? "/upgrade" : "/account";

  const rl = await rateLimit("billing", profile.id);
  if (!rl.allowed) redirect(`${base}?billing=rate_limited${nextParam}`);

  // Déjà abonné (abonnement en vigueur) : changement de plan par le portail, jamais de double abonnement
  if (effectiveTier(profile) !== "free" && profile.stripe_subscription_id) {
    return openBillingPortal();
  }

  let url: string | null = null;
  try {
    const customerId = await ensureStripeCustomer(profile);
    const locale = profile.locale === "en" || profile.locale === "es" ? profile.locale : "fr";
    // Double-clic, deux onglets ou rafale : mêmes paramètres => même clé => Stripe renvoie la même session
    const idempotencyKey = checkoutIdempotencyKey(profile.id, { customerId, tier, interval, origin, next: nextParam, locale });
    const session = await getStripe().checkout.sessions.create({
      mode: "subscription",
      customer: customerId,
      client_reference_id: profile.id,
      line_items: [{ price: priceIdFor(tier, interval), quantity: 1 }],
      subscription_data: { metadata: { supabase_user_id: profile.id } },
      allow_promotion_codes: true,
      // Paiement en euros uniquement : prix TTC des CGV, sans conversion de devise par Stripe
      adaptive_pricing: { enabled: false },
      locale,
      success_url: `${publicEnv.appUrl}${base}?checkout=success${nextParam}`,
      cancel_url: `${publicEnv.appUrl}${base}?checkout=cancel${nextParam}`,
    }, { idempotencyKey });
    url = session.url;
  } catch (error) {
    captureError(error, { action: "startCheckout" });
    redirect(error instanceof ConfigError ? `${base}?billing=not_configured${nextParam}` : `${base}?billing=error${nextParam}`);
  }
  if (!url) redirect(`${base}?billing=error${nextParam}`);
  redirect(url);
}

export async function openBillingPortal(): Promise<void> {
  const { profile } = await requireUser("/account");
  if (!profile.stripe_customer_id) redirect("/account?billing=no_customer");

  const rl = await rateLimit("billing", profile.id);
  if (!rl.allowed) redirect("/account?billing=rate_limited");

  let url: string | null = null;
  try {
    const session = await getStripe().billingPortal.sessions.create({
      customer: profile.stripe_customer_id,
      return_url: `${publicEnv.appUrl}/account`,
      locale: "fr",
    });
    url = session.url;
  } catch (error) {
    captureError(error, { action: "openBillingPortal" });
    redirect(error instanceof ConfigError ? "/account?billing=not_configured" : "/account?billing=error");
  }
  redirect(url);
}

/** Paramètres du profil — uniquement les 4 champs de la liste blanche. */
export async function updateProfileSettings(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { userId } = await requireUser("/account");
  const parsed = profileSettingsSchema.safeParse(formToObject(formData));
  if (!parsed.success) return { ok: false, message: "Vérifiez les champs.", fieldErrors: fieldErrors(parsed.error) };

  const supabase = await createSupabaseServerClient();
  const v = parsed.data;
  const { error } = await supabase
    .from("profiles")
    .update({
      display_name: v.display_name,
      self_declared_level: v.self_declared_level,
      preferred_currency: v.preferred_currency,
      timezone: v.timezone,
    })
    .eq("id", userId);
  if (error) return { ok: false, message: userMessageForDbError(error, "profile.update") };

  revalidatePath("/", "layout");
  return { ok: true, message: "Préférences enregistrées." };
}

/** Active / coupe les e-mails d'alerte (seule colonne e-mail modifiable par le membre). */
export async function setEmailAlerts(formData: FormData): Promise<void> {
  const { userId } = await requireUser("/account");
  const enable = formData.get("enable") === "true";
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("profiles").update({ email_alerts_opt_out: !enable }).eq("id", userId);
  if (error) captureError(error, { action: "setEmailAlerts" });
  revalidatePath("/account");
}
