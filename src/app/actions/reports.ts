"use server";

import { requireUser } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { rateLimit } from "@/lib/connectors/rate-limit";
import { userMessageForDbError } from "@/lib/db/errors";
import { anomalyReportSchema, fieldErrors } from "@/lib/domain/schemas";
import { formToObject, type ActionState } from "@/lib/actions";

/**
 * Signalement d'anomalie (fiche ou cours).
 * Double protection : rate limit Redis (5/h) + garde SQL (10/h, anti-doublon ouvert).
 */
export async function submitAnomalyReport(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { userId } = await requireUser();

  const rl = await rateLimit("report", userId);
  if (!rl.allowed) return { ok: false, message: "Trop de signalements récents. Réessayez plus tard." };

  const parsed = anomalyReportSchema.safeParse(formToObject(formData));
  if (!parsed.success) return { ok: false, message: "Vérifiez le formulaire.", fieldErrors: fieldErrors(parsed.error) };

  const supabase = await createSupabaseServerClient();
  const v = parsed.data;
  const { error } = await supabase.from("anomaly_reports").insert({
    target_type: v.target_type,
    target_id: v.target_id,
    reason: v.reason,
    description: v.description,
  });
  if (error) return { ok: false, message: userMessageForDbError(error, "report.create") };

  return { ok: true, message: "Merci. Votre signalement a été transmis à l'équipe éditoriale." };
}
