"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { rateLimit } from "@/lib/connectors/rate-limit";
import { captureError } from "@/lib/connectors/monitoring";

/**
 * Suppression VOLONTAIRE de toutes ses données de journal (lignes + révisions,
 * ces dernières par ON DELETE CASCADE). Ouverte à tout membre, y compris
 * repassé en free : aucune donnée n'est retenue contre son gré.
 * Client lié à l'utilisateur => la RLS limite la suppression à ses propres lignes.
 */
export async function deleteMyJournalData(formData: FormData): Promise<void> {
  const { userId } = await requireUser("/upgrade");
  // Mot de confirmation dans l'une des 3 langues (fr SUPPRIMER, en DELETE, es ELIMINAR), casse ignorée
  const word = String(formData.get("confirm") ?? "").trim().toUpperCase();
  if (!["SUPPRIMER", "DELETE", "ELIMINAR"].includes(word)) redirect("/upgrade?deleted=confirm");

  const rl = await rateLimit("journalWrite", userId);
  if (!rl.allowed) redirect("/upgrade?deleted=rate_limited");

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("investment_journal_entries").delete().eq("user_id", userId);
  if (error) {
    captureError(error, { action: "deleteMyJournalData" });
    redirect("/upgrade?deleted=error");
  }
  revalidatePath("/journal");
  redirect("/upgrade?deleted=1");
}
