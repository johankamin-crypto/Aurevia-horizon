"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { checkFeature } from "@/lib/auth/session";
import { upgradePath } from "@/lib/auth/entitlements";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { rateLimit } from "@/lib/connectors/rate-limit";
import { bumpNamespace, CACHE_NAMESPACES } from "@/lib/connectors/cache";
import { captureError } from "@/lib/connectors/monitoring";

const idSchema = z.uuid();
const backSchema = z.string().max(300).regex(/^\/assets\/etf(?:\/[0-9a-f-]{36})?(?:\?[^\s#]*)?$/i);

/**
 * « Ajouter au journal » depuis le référentiel : la base vérifie l'accès payant,
 * crée au besoin la ligne minimale (origin = 'reference') et renvoie son identifiant.
 * Le membre complète ensuite sa ligne dans le formulaire habituel du journal.
 */
export async function addReferenceToJournal(formData: FormData): Promise<void> {
  const parsed = idSchema.safeParse(formData.get("id"));
  const backParsed = backSchema.safeParse(formData.get("back"));
  const back = backParsed.success ? backParsed.data : "/assets/etf";
  if (!parsed.success) redirect(back);
  const id = parsed.data;
  const withError = (code: string) => `${back}${back.includes("?") ? "&" : "?"}error=${code}`;

  const check = await checkFeature("journal");
  if (!check.ok) {
    redirect(check.reason === "auth" ? `/login?next=${encodeURIComponent(back)}` : upgradePath("journal", back));
  }

  const rl = await rateLimit("journalWrite", check.ctx.userId);
  if (!rl.allowed) redirect(withError("rate_limited"));

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("reference_journal_asset", { p_id: id });
  if (error || typeof data !== "string") {
    const code = error?.message?.includes("AUREVIA_CURRENCY_UNSUPPORTED") ? "currency" : "error";
    if (code === "error") captureError(error ?? new Error("reference_journal_asset: réponse vide"), { action: "addReferenceToJournal" });
    redirect(withError(code));
  }
  // La nouvelle ligne doit apparaître tout de suite dans le sélecteur du journal (cache 5 min)
  await bumpNamespace(CACHE_NAMESPACES.catalog);
  redirect(`/journal/new?asset=${encodeURIComponent(data)}`);
}
