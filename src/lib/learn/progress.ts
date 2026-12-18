import "server-only";
import { cache } from "react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { LearningProgressRow } from "@/lib/db/types";

/**
 * Progression du membre connecté : au plus 8 lignes, lues par l'index
 * UNIQUE(user_id, course_code). Lecture RLS (user_id = auth.uid()).
 * Mémoïsée par requête (React cache) : une seule lecture par rendu de page.
 */
export const getMyProgress = cache(async (userId: string): Promise<Map<string, LearningProgressRow>> => {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("learning_progress")
    .select("course_code, completed, best_score, last_score, attempts_count, last_attempted_at, first_completed_at")
    .eq("user_id", userId)
    .limit(8);
  if (error) throw new Error(error.message);
  return new Map(((data ?? []) as LearningProgressRow[]).map((r) => [r.course_code, r]));
});
