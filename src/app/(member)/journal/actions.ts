"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { searchPublishedAssetOptions } from "@/lib/journal/queries";
import { checkFeature, requireUser } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { rateLimit } from "@/lib/connectors/rate-limit";
import { userMessageForDbError } from "@/lib/db/errors";
import { fieldErrors, journalEntrySchema, journalReviewSchema } from "@/lib/domain/schemas";
import { formToObject, type ActionState } from "@/lib/actions";

/*
 * Toutes les actions :
 *  1. re-vérifient la session côté serveur (requireUser) ;
 *  2. appliquent un rate limit par utilisateur ;
 *  3. valident via une LISTE BLANCHE zod (aucun champ non prévu n'atteint la base) ;
 *  4. écrivent avec le client lié à l'utilisateur => RLS + GRANT par colonne.
 */

const idSchema = z.uuid();

const PLAN_MESSAGE =
  "Le Journal est réservé à l'offre payante. Vos données sont conservées : vous pouvez les retrouver en reprenant un abonnement depuis « Passer à l'offre payante ».";

/**
 * write = création/modification (offre payante requise, comme en base).
 * delete = suppression volontaire : toujours permise, même repassé en free.
 */
async function guard(kind: "write" | "delete" = "write"): Promise<{ userId: string } | ActionState> {
  let userId: string;
  if (kind === "write") {
    const check = await checkFeature("journal");
    if (!check.ok) {
      if (check.reason === "auth") redirect("/login?next=/journal");
      return { ok: false, message: PLAN_MESSAGE };
    }
    userId = check.ctx.userId;
  } else {
    userId = (await requireUser()).userId;
  }
  const rl = await rateLimit("journalWrite", userId);
  if (!rl.allowed) return { ok: false, message: "Trop d'actions rapprochées. Patientez une minute." };
  return { userId };
}

export async function createJournalEntry(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const g = await guard();
  if ("ok" in g) return g;

  const parsed = journalEntrySchema.safeParse({ ...formToObject(formData), is_active: "true" });
  if (!parsed.success) return { ok: false, message: "Vérifiez les champs signalés.", fieldErrors: fieldErrors(parsed.error) };

  const supabase = await createSupabaseServerClient();
  const v = parsed.data;
  const { data, error } = await supabase
    .from("investment_journal_entries")
    .insert({
      asset_id: v.asset_id,
      account_wrapper: v.account_wrapper,
      horizon: v.horizon,
      monthly_amount: v.monthly_amount,
      monthly_currency: v.monthly_currency,
      investment_day_of_month: v.investment_day_of_month,
      personal_thesis: v.personal_thesis,
      personal_review_trigger: v.personal_review_trigger,
      alert_mode: v.alert_mode,
      is_active: true,
    })
    .select("id")
    .single();

  if (error) return { ok: false, message: userMessageForDbError(error, "journal.create") };
  revalidatePath("/journal");
  redirect(`/journal/${data.id}?created=1`);
}

export async function updateJournalEntry(entryId: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const g = await guard();
  if ("ok" in g) return g;
  if (!idSchema.safeParse(entryId).success) return { ok: false, message: "Ligne introuvable." };

  const parsed = journalEntrySchema.safeParse(formToObject(formData));
  if (!parsed.success) return { ok: false, message: "Vérifiez les champs signalés.", fieldErrors: fieldErrors(parsed.error) };

  const supabase = await createSupabaseServerClient();
  const v = parsed.data;
  const { data, error } = await supabase
    .from("investment_journal_entries")
    .update({
      asset_id: v.asset_id,
      account_wrapper: v.account_wrapper,
      horizon: v.horizon,
      monthly_amount: v.monthly_amount,
      monthly_currency: v.monthly_currency,
      investment_day_of_month: v.investment_day_of_month,
      personal_thesis: v.personal_thesis,
      personal_review_trigger: v.personal_review_trigger,
      alert_mode: v.alert_mode,
      is_active: v.is_active,
    })
    .eq("id", entryId)
    .select("id");

  if (error) return { ok: false, message: userMessageForDbError(error, "journal.update") };
  if (!data?.length) return { ok: false, message: "Ligne introuvable." }; // RLS : pas à vous
  revalidatePath("/journal");
  revalidatePath(`/journal/${entryId}`);
  return { ok: true, message: "Ligne mise à jour." };
}

export async function deleteJournalEntry(entryId: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const g = await guard("delete");
  if ("ok" in g) return g;
  if (!idSchema.safeParse(entryId).success) return { ok: false, message: "Ligne introuvable." };
  if (formData.get("confirm") !== "on") {
    return { ok: false, message: "Cochez la case de confirmation : la suppression efface aussi les révisions." };
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.from("investment_journal_entries").delete().eq("id", entryId).select("id");
  if (error) return { ok: false, message: userMessageForDbError(error, "journal.delete") };
  if (!data?.length) return { ok: false, message: "Ligne introuvable." };
  revalidatePath("/journal");
  redirect("/journal?deleted=1");
}

export async function addJournalReview(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const g = await guard();
  if ("ok" in g) return g;

  const parsed = journalReviewSchema.safeParse(formToObject(formData));
  if (!parsed.success) return { ok: false, message: "Vérifiez les champs signalés.", fieldErrors: fieldErrors(parsed.error) };

  const supabase = await createSupabaseServerClient();
  const v = parsed.data;
  const { error } = await supabase.from("journal_reviews").insert({
    journal_entry_id: v.journal_entry_id,
    period_month: v.period_month,
    note: v.note,
    decision_summary: v.decision_summary,
    allocated_amount_note: v.allocated_amount_note,
    allocated_currency: v.allocated_currency,
  });
  if (error) return { ok: false, message: userMessageForDbError(error, "review.create") };
  revalidatePath(`/journal/${v.journal_entry_id}`);
  return { ok: true, message: "Révision enregistrée." };
}

export async function deleteJournalReview(reviewId: string, entryId: string): Promise<void> {
  const g = await guard("delete");
  if ("ok" in g) return;
  if (!idSchema.safeParse(reviewId).success || !idSchema.safeParse(entryId).success) return;
  const supabase = await createSupabaseServerClient();
  await supabase.from("journal_reviews").delete().eq("id", reviewId);
  revalidatePath(`/journal/${entryId}`);
}

/** Authenticated, rate-limited catalogue search; no writes, no external calls. */
export async function searchJournalOptions(raw: string, selectedId: string): Promise<
  { ok: true; items: import("@/lib/db/types").AssetOptionRow[]; total: number } |
  { ok: false }
> {
  const parsed = z.object({ raw: z.string().max(80), selectedId: z.string().max(36) }).safeParse({ raw, selectedId });
  if (!parsed.success) return { ok: false };
  const check = await checkFeature("journal");
  if (!check.ok || !(await rateLimit("search", check.ctx.userId)).allowed) return { ok: false };
  try { return { ok: true, ...(await searchPublishedAssetOptions(parsed.data.raw, parsed.data.selectedId)) }; }
  catch { return { ok: false }; }
}
