import "server-only";
/**
 * Point d'entrée SERVEUR de la formation intensive.
 * `server-only` garantit que les bonnes réponses ne peuvent pas être importées côté client.
 */
import { cache } from "react";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export { INTENSIVE_CONTENT_VERSION, lessonByNumber, localizedLessons, localizedModules } from "./lessons.data";
export { INTENSIVE_LESSON_COUNT, INTENSIVE_PASS_SCORE, INTENSIVE_QUIZ_SIZE } from "./types";
export type { IntensiveLesson, IntensiveModule } from "./types";
export { unlockDate, unlockedCount } from "./schedule";

export interface IntensiveProgressRow {
  lesson: number;
  completed: boolean;
  best_score: number | null;
  attempts_count: number;
}

/**
 * Démarrage et progression du membre connecté (lecture RLS : user_id = auth.uid()).
 * Au plus 1 + 24 lignes. Mémoïsé par requête.
 */
export const getMyIntensiveState = cache(async (userId: string) => {
  const supabase = await createSupabaseServerClient();
  const [enrollment, progress] = await Promise.all([
    supabase.from("intensive_enrollments").select("started_at").eq("user_id", userId).maybeSingle(),
    supabase.from("intensive_progress").select("lesson, completed, best_score, attempts_count").eq("user_id", userId).limit(24),
  ]);
  if (enrollment.error) throw new Error(enrollment.error.message);
  if (progress.error) throw new Error(progress.error.message);
  return {
    startedAt: (enrollment.data?.started_at as string | undefined) ?? null,
    progress: new Map(((progress.data ?? []) as IntensiveProgressRow[]).map((r) => [r.lesson, r])),
  };
});
