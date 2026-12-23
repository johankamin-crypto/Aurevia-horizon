"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { captureWarning } from "@/lib/connectors/monitoring";
import { safeNextPath } from "@/lib/safe-redirect";
import type { ActionState } from "@/lib/actions";

const schema = z.object({
  password: z.string().min(10, "Le mot de passe doit contenir au moins 10 caractères.").max(72),
  confirm: z.string(),
  next: z.string().optional(),
});

/** Choix ou changement du mot de passe de l'utilisateur connecté (session vérifiée côté serveur). */
export async function savePassword(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireUser("/account/password");
  const parsed = schema.safeParse({
    password: formData.get("password"),
    confirm: formData.get("confirm"),
    next: formData.get("next") ?? undefined,
  });
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Vérifiez le formulaire." };
  if (parsed.data.password !== parsed.data.confirm) return { ok: false, message: "Les deux mots de passe ne correspondent pas." };

  const supabase = await createSupabaseServerClient();
  // password_set : simple repère d'interface (« mot de passe déjà choisi »), sans valeur de sécurité
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password, data: { password_set: true } });
  if (error) {
    if (error.code === "weak_password") return { ok: false, message: "Ce mot de passe est trop faible. Choisissez-en un plus long ou moins courant." };
    if (error.code === "same_password") return { ok: false, message: "Choisissez un mot de passe différent de l'actuel." };
    captureWarning("updateUser(password) a échoué", { status: error.status, code: error.code });
    return { ok: false, message: "Une erreur technique est survenue. Réessayez dans un instant." };
  }

  const next = parsed.data.next ? safeNextPath(parsed.data.next, "/account") : null;
  if (next) redirect(next);
  return { ok: true, message: "Mot de passe enregistré." };
}
