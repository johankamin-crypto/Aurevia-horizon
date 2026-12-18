"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { invalidateCatalog } from "@/lib/assets/queries";
import { assetFormSchema, toSavePayload } from "@/lib/assets/admin-schema";
import { parsePublishBlocked, publicationErrorLabels } from "@/lib/assets/publication";
import { userMessageForDbError } from "@/lib/db/errors";
import { fieldErrors } from "@/lib/domain/schemas";
import { PUBLISHED_STATUSES } from "@/lib/domain/enums";
import { formToObject, type ActionState } from "@/lib/actions";

/*
 * Toute écriture éditoriale passe par une fonction SQL SECURITY DEFINER qui :
 *  - revérifie is_admin(),
 *  - contrôle les prérequis de publication et les transitions,
 *  - écrit admin_audit_logs dans la MÊME transaction.
 * Après succès : invalidation immédiate du cache du catalogue publié.
 */

function dbError(error: { message?: string; code?: string }, context: string): ActionState {
  const blocked = parsePublishBlocked(error.message);
  if (blocked) {
    return { ok: false, message: `Publication impossible — à compléter : ${publicationErrorLabels(blocked).join(" ; ")}.` };
  }
  return { ok: false, message: userMessageForDbError(error, context) };
}

export async function saveAsset(assetId: string | null, _prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  if (assetId !== null && !z.uuid().safeParse(assetId).success) return { ok: false, message: "Fiche introuvable." };

  const raw = { ...formToObject(formData), analysis_horizons: formData.getAll("analysis_horizons").map(String) };
  const parsed = assetFormSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, message: "Vérifiez les champs signalés.", fieldErrors: fieldErrors(parsed.error) };

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("admin_save_asset", { p_asset_id: assetId, p_data: toSavePayload(parsed.data) });
  if (error) return dbError(error, "admin.asset.save");

  await invalidateCatalog(assetId ? "asset.update" : "asset.create");
  revalidatePath("/admin/assets");
  revalidatePath("/assets");

  if (!assetId) redirect(`/admin/assets/${data as string}?saved=created`);
  revalidatePath(`/admin/assets/${assetId}`);
  revalidatePath(`/assets/${assetId}`);
  return { ok: true, message: "Fiche enregistrée (auditée). Le catalogue a été rafraîchi." };
}

const statusSchema = z.object({
  asset_id: z.uuid(),
  status: z.enum(PUBLISHED_STATUSES),
  note: z
    .string()
    .trim()
    .max(500)
    .optional()
    .transform((v) => (v ? v : null)),
});

export async function changeAssetStatus(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const parsed = statusSchema.safeParse(formToObject(formData));
  if (!parsed.success) return { ok: false, message: "Demande invalide." };

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc("admin_set_asset_status", {
    p_asset_id: parsed.data.asset_id,
    p_status: parsed.data.status,
    p_note: parsed.data.note,
  });
  if (error) return dbError(error, "admin.asset.status");

  await invalidateCatalog(`asset.status:${parsed.data.status}`);
  revalidatePath("/admin/assets");
  revalidatePath(`/admin/assets/${parsed.data.asset_id}`);
  revalidatePath("/assets");
  revalidatePath(`/assets/${parsed.data.asset_id}`);
  return { ok: true, message: "Statut mis à jour (audité)." };
}
