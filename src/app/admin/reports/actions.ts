"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { userMessageForDbError } from "@/lib/db/errors";
import { fieldErrors, reportStatusUpdateSchema } from "@/lib/domain/schemas";
import { formToObject, type ActionState } from "@/lib/actions";

/**
 * Changement de statut d'un signalement.
 * La fonction SQL vérifie is_admin() ET écrit l'audit dans la même transaction :
 * impossible de modifier un signalement sans trace.
 */
export async function updateReportStatus(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const parsed = reportStatusUpdateSchema.safeParse(formToObject(formData));
  if (!parsed.success) return { ok: false, message: "Données invalides.", fieldErrors: fieldErrors(parsed.error) };

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc("admin_update_report_status", {
    p_report_id: parsed.data.report_id,
    p_status: parsed.data.status,
    p_note: parsed.data.note,
  });
  if (error) return { ok: false, message: userMessageForDbError(error, "admin.report.status") };

  revalidatePath("/admin/reports");
  revalidatePath("/admin");
  return { ok: true, message: "Statut mis à jour (audité)." };
}
