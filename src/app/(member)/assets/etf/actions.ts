"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { checkFeature } from "@/lib/auth/session";
import { upgradePath } from "@/lib/auth/entitlements";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { rateLimit } from "@/lib/connectors/rate-limit";
import { bumpNamespace, CACHE_NAMESPACES } from "@/lib/connectors/cache";
import { captureError } from "@/lib/connectors/monitoring";

const isinSchema = z.string().trim().toUpperCase().regex(/^[A-Z]{2}[A-Z0-9]{9}[0-9]$/);

/**
 * « Ajouter au journal » depuis le référentiel : la base vérifie l'accès payant,
 * crée au besoin la ligne minimale (origin = 'reference') et renvoie son identifiant.
 * Le membre complète ensuite sa ligne dans le formulaire habituel du journal.
 */
export async function addReferenceToJournal(formData: FormData): Promise<void> {
  const parsed = isinSchema.safeParse(formData.get("isin"));
  if (!parsed.success) redirect("/assets/etf");
  const isin = parsed.data;

  const check = await checkFeature("journal");
  if (!check.ok) {
    redirect(check.reason === "auth" ? `/login?next=${encodeURIComponent("/assets/etf")}` : upgradePath("journal", "/assets/etf"));
  }

  const rl = await rateLimit("journalWrite", check.ctx.userId);
  if (!rl.allowed) redirect(`/assets/etf?q=${encodeURIComponent(isin)}&error=rate_limited`);

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("reference_journal_asset", { p_isin: isin });
  if (error || typeof data !== "string") {
    const code = error?.message?.includes("AUREVIA_CURRENCY_UNSUPPORTED") ? "currency" : "error";
    if (code === "error") captureError(error ?? new Error("reference_journal_asset: réponse vide"), { action: "addReferenceToJournal" });
    redirect(`/assets/etf?q=${encodeURIComponent(isin)}&error=${code}`);
  }
  // La nouvelle ligne doit apparaître tout de suite dans le sélecteur du journal (cache 5 min)
  await bumpNamespace(CACHE_NAMESPACES.catalog);
  redirect(`/journal/new?asset=${encodeURIComponent(data)}`);
}
