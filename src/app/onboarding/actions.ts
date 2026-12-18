"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import { hasPaidAccess } from "@/lib/auth/entitlements";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { ONBOARDING_PATHS, USER_LEVELS } from "@/lib/domain/enums";
import { captureError } from "@/lib/connectors/monitoring";

const schema = z.object({
  path: z.enum(ONBOARDING_PATHS),
  self_declared_level: z
    .union([z.enum(USER_LEVELS), z.literal("")])
    .optional()
    .transform((v) => (v ? v : null)),
});

const DESTINATIONS = {
  full: "/learn",
  express: "/onboarding/express",
  direct: "/journal?welcome=direct",
} as const;

/**
 * Enregistre la porte d'entrée choisie (modifiable à tout moment) et le niveau
 * ressenti. Écriture via le client lié à la session : seules les colonnes
 * onboarding_path et self_declared_level sont autorisées par la base.
 */
export async function chooseOnboarding(formData: FormData): Promise<void> {
  const { userId, profile } = await requireUser("/onboarding");
  const parsed = schema.safeParse({ path: formData.get("path"), self_declared_level: formData.get("self_declared_level") ?? undefined });
  if (!parsed.success) redirect("/onboarding?error=1");

  const update: { onboarding_path: string; self_declared_level?: string | null } = { onboarding_path: parsed.data.path };
  // Le niveau n'est modifié que s'il est renseigné : un champ laissé vide n'efface rien
  if (parsed.data.self_declared_level) update.self_declared_level = parsed.data.self_declared_level;

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("profiles").update(update).eq("id", userId);
  if (error) {
    captureError(error, { action: "chooseOnboarding" });
    redirect("/onboarding?error=1");
  }

  // E-mail de bienvenue : seulement mis en file (aucun appel externe au clic), une seule fois par membre.
  // Un rejeu (double-clic, changement de choix) est journalisé « skipped_duplicate » sans renvoi.
  const { error: queueError } = await createSupabaseAdminClient().rpc("enqueue_alert", {
    p_user_id: userId,
    p_dedup_key: "onboarding_welcome",
    p_event_type: "onboarding_welcome",
    p_channel: "email",
    p_payload: { path: parsed.data.path },
  });
  if (queueError) captureError(queueError, { action: "chooseOnboarding.enqueueWelcome" });

  revalidatePath("/", "layout");
  // « Accès direct » : le Journal pour un compte payant ; sinon le catalogue gratuit (pas de détour par l'offre)
  if (parsed.data.path === "direct" && !hasPaidAccess(profile)) redirect("/assets?welcome=direct");
  redirect(DESTINATIONS[parsed.data.path]);
}
