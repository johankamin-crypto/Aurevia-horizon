"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import { canUseFeature, upgradePath } from "@/lib/auth/entitlements";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { rateLimit } from "@/lib/connectors/rate-limit";
import { captureError } from "@/lib/connectors/monitoring";
import { getMyIntensiveState, INTENSIVE_PASS_SCORE, lessonByNumber, unlockedCount } from "@/lib/intensive/catalog";
import { grade } from "@/lib/learn/grading";
import type { QuizState } from "@/lib/learn/quiz-state";
import { getI18n } from "@/lib/i18n/server";

/*
 * Formation intensive — règles appliquées AVANT toute correction (pour ne jamais révéler
 * les réponses d'un cours fermé) puis revérifiées en base par record_intensive_attempt() :
 *  - abonnement actif (canUseFeature + profile_has_paid_access en base) ;
 *  - cours ouvert selon la date de démarrage (unlockedCount + intensive_unlocked_count en base) ;
 *  - correction 100 % serveur, écriture réservée au rôle serveur, idempotente.
 */

const attemptSchema = z.uuid();

export async function startIntensive(): Promise<void> {
  const { profile } = await requireUser("/formation");
  if (!canUseFeature(profile, "intensive_program")) redirect(upgradePath("intensive_program", "/formation"));

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc("intensive_start");
  if (error) {
    captureError(error, { action: "startIntensive" });
    redirect(error.message.includes("AUREVIA_PAID_REQUIRED") ? "/formation?error=plan" : "/formation?error=start");
  }
  revalidatePath("/formation");
  redirect("/formation/1");
}

export async function submitIntensiveQuiz(n: number, _prev: QuizState, formData: FormData): Promise<QuizState> {
  const { userId, profile } = await requireUser(`/formation/${n}`);
  const { t, locale } = await getI18n();
  const T = t.intensive;

  const lesson = lessonByNumber(n, locale);
  if (!lesson) return { ok: false, message: T.errorLocked };
  if (!canUseFeature(profile, "intensive_program")) return { ok: false, message: T.errorPlan };

  const { startedAt } = await getMyIntensiveState(userId);
  if (n > unlockedCount(startedAt, profile.timezone)) return { ok: false, message: T.errorLocked };

  const attempt = attemptSchema.safeParse(formData.get("attempt_id"));
  if (!attempt.success) return { ok: false, message: T.errorSave };

  const answers: Record<string, string> = {};
  for (const q of lesson.quiz) {
    const v = formData.get(`answer:${q.id}`);
    if (typeof v !== "string" || !/^[a-c]$/.test(v)) return { ok: false, message: T.errorAnswers };
    answers[q.id] = v;
  }

  const rl = await rateLimit("quiz", userId);
  if (!rl.allowed) return { ok: false, message: "Beaucoup de tentatives rapprochées. Réessayez dans quelques minutes." };

  const { score, results } = grade(lesson.quiz, answers);
  const base: QuizState = {
    ok: true,
    attemptId: attempt.data,
    score,
    total: lesson.quiz.length,
    passed: score >= INTENSIVE_PASS_SCORE,
    results,
  };

  const { data, error } = await createSupabaseAdminClient().rpc("record_intensive_attempt", {
    p_user_id: userId,
    p_lesson: n,
    p_score: score,
    p_attempt_id: attempt.data,
  });
  if (error) {
    captureError(error, { action: "submitIntensiveQuiz", lesson: n });
    return { ...base, message: T.errorSave };
  }

  const saved = data as { best_score: number | null; completed: boolean; duplicate: boolean };
  revalidatePath("/formation");
  return {
    ...base,
    bestScore: saved.best_score,
    completed: saved.completed,
    duplicate: saved.duplicate,
    message: saved.duplicate ? "Cette tentative était déjà enregistrée (double envoi ignoré)." : undefined,
  };
}
