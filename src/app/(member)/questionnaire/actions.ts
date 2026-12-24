"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { captureError } from "@/lib/connectors/monitoring";
import { USER_LEVELS } from "@/lib/domain/enums";
import { INTEREST_TOPICS, KNOWLEDGE_TOPICS, SITUATIONS } from "@/lib/learn/path";

const schema = z.object({
  level: z.union([z.enum(USER_LEVELS), z.literal("")]),
  knowledge: z.array(z.enum(KNOWLEDGE_TOPICS)).max(KNOWLEDGE_TOPICS.length),
  interests: z.array(z.enum(INTEREST_TOPICS)).max(INTEREST_TOPICS.length),
  situation: z.union([z.enum(SITUATIONS), z.literal("")]),
});

/**
 * Enregistre le questionnaire (tout est facultatif). Écriture via la session :
 * la base n'autorise que les colonnes knowledge / interests / situation sur la
 * ligne du membre (RLS + droits par colonne, migration 011), et le niveau ressenti
 * sur son profil.
 */
export async function saveLearningProfile(formData: FormData): Promise<void> {
  const { userId } = await requireUser("/questionnaire");
  const parsed = schema.safeParse({
    level: formData.get("level") ?? "",
    knowledge: [...new Set(formData.getAll("knowledge").map(String))],
    interests: [...new Set(formData.getAll("interests").map(String))],
    situation: formData.get("situation") ?? "",
  });
  if (!parsed.success) redirect("/questionnaire?error=1");

  const supabase = await createSupabaseServerClient();
  const row = {
    knowledge: parsed.data.knowledge,
    interests: parsed.data.interests,
    situation: parsed.data.situation || null,
  };

  const { data: updated, error: updateError } = await supabase.from("learning_profiles").update(row).eq("user_id", userId).select("user_id");
  let error = updateError;
  if (!error && (!updated || updated.length === 0)) {
    ({ error } = await supabase.from("learning_profiles").insert(row));
  }
  if (!error && parsed.data.level) {
    ({ error } = await supabase.from("profiles").update({ self_declared_level: parsed.data.level }).eq("id", userId));
  }
  if (error) {
    captureError(error, { action: "saveLearningProfile" });
    redirect("/questionnaire?error=1");
  }

  revalidatePath("/learn");
  revalidatePath("/questionnaire");
  redirect("/questionnaire?saved=1#parcours");
}

/** Efface les réponses (le niveau ressenti reste modifiable depuis le compte). */
export async function clearLearningProfile(): Promise<void> {
  const { userId } = await requireUser("/questionnaire");
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("learning_profiles").delete().eq("user_id", userId);
  if (error) {
    captureError(error, { action: "clearLearningProfile" });
    redirect("/questionnaire?error=1");
  }
  revalidatePath("/learn");
  revalidatePath("/questionnaire");
  redirect("/questionnaire?cleared=1");
}
