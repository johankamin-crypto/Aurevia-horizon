"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getCurrentUserId } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isLocale, LOCALE_COOKIE } from "@/lib/i18n/config";
import { safeNextPath } from "@/lib/safe-redirect";
import { captureError } from "@/lib/connectors/monitoring";

/**
 * Changement de langue (sélecteur FR / EN / ES).
 * - Valeur validée par liste blanche (fr | en | es) : rien d'autre n'est écrit.
 * - Cookie pour tous (visiteur compris), 1 an, httpOnly.
 * - Membre connecté : profiles.locale mis à jour avec SON client (RLS + GRANT de colonne).
 * - Retour sur la page d'origine (chemin interne uniquement).
 * Aucun appel externe : action très légère, sans risque à 20 000 utilisateurs.
 */
export async function setLocale(formData: FormData): Promise<void> {
  const locale = formData.get("locale");
  const back = safeNextPath(typeof formData.get("returnTo") === "string" ? (formData.get("returnTo") as string) : null, "/");
  if (!isLocale(locale)) redirect(back);

  (await cookies()).set(LOCALE_COOKIE, locale, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
  });

  const userId = await getCurrentUserId();
  if (userId) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.from("profiles").update({ locale }).eq("id", userId);
    if (error) captureError(error, { action: "setLocale" }); // le cookie suffit pour l'affichage
  }

  revalidatePath("/", "layout");
  redirect(back);
}
