"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { rateLimit } from "@/lib/connectors/rate-limit";
import { captureError } from "@/lib/connectors/monitoring";
import { courseByCode, expressQuestions, expressSuggestions, grade, PASS_SCORE } from "@/lib/learn/catalog";
import type { QuizState } from "@/lib/learn/quiz-state";
import { getLocale } from "@/lib/i18n/server";

/*
 * Correction 100 % serveur :
 *  - le navigateur n'envoie que ses choix ; les bonnes réponses ne quittent jamais le serveur avant correction ;
 *  - l'utilisateur est celui de la session vérifiée (jamais un identifiant envoyé par le client) ;
 *  - l'écriture passe par record_quiz_attempt(), réservée au rôle serveur, idempotente
 *    sur l'identifiant de tentative (double-clic, retry réseau => aucun double comptage).
 */

const attemptSchema = z.uuid();

function readAnswers(formData: FormData, questionIds: string[]): Record<string, string> | null {
  const answers: Record<string, string> = {};
  for (const id of questionIds) {
    const v = formData.get(`answer:${id}`);
    if (typeof v !== "string" || !/^[a-z]$/.test(v)) return null;
    answers[id] = v;
  }
  return answers;
}

export async function submitCourseQuiz(courseCode: string, _prev: QuizState, formData: FormData): Promise<QuizState> {
  const { userId } = await requireUser("/learn");
  // Correction identique dans toutes les langues (mêmes identifiants) ; seuls les textes renvoyés changent
  const course = courseByCode(courseCode, await getLocale());
  if (!course) return { ok: false, message: "Cours introuvable." };

  const attempt = attemptSchema.safeParse(formData.get("attempt_id"));
  if (!attempt.success) return { ok: false, message: "Tentative invalide : rechargez la page." };

  const answers = readAnswers(formData, course.quiz.map((q) => q.id));
  if (!answers) return { ok: false, message: "Répondez aux 3 questions avant de valider." };

  const rl = await rateLimit("quiz", userId);
  if (!rl.allowed) return { ok: false, message: "Beaucoup de tentatives rapprochées. Réessayez dans quelques minutes." };

  const { score, results } = grade(course.quiz, answers);

  const { data, error } = await createSupabaseAdminClient().rpc("record_quiz_attempt", {
    p_user_id: userId,
    p_course_code: course.code,
    p_score: score,
    p_attempt_id: attempt.data,
  });

  const base: QuizState = {
    ok: true,
    attemptId: attempt.data,
    score,
    total: course.quiz.length,
    passed: score >= PASS_SCORE,
    results,
  };

  if (error) {
    // La correction reste affichée : seule la sauvegarde a échoué
    captureError(error, { action: "submitCourseQuiz", course: course.code });
    return { ...base, message: "Votre résultat s'affiche, mais n'a pas pu être enregistré. Réessayez plus tard." };
  }

  const saved = data as { best_score: number | null; completed: boolean; duplicate: boolean };
  revalidatePath("/learn");
  return {
    ...base,
    bestScore: saved.best_score,
    completed: saved.completed,
    duplicate: saved.duplicate,
    message: saved.duplicate ? "Cette tentative était déjà enregistrée (double envoi ignoré)." : undefined,
  };
}

export async function submitExpressQuiz(_prev: QuizState, formData: FormData): Promise<QuizState> {
  const { userId } = await requireUser("/onboarding/express");
  const locale = await getLocale();
  const items = expressQuestions(locale);

  const attempt = attemptSchema.safeParse(formData.get("attempt_id"));
  if (!attempt.success) return { ok: false, message: "Tentative invalide : rechargez la page." };

  const answers = readAnswers(formData, items.map((i) => i.question.id));
  if (!answers) return { ok: false, message: `Répondez aux ${items.length} questions avant de valider.` };

  const rl = await rateLimit("quiz", userId);
  if (!rl.allowed) return { ok: false, message: "Beaucoup de tentatives rapprochées. Réessayez dans quelques minutes." };

  const { score, results } = grade(
    items.map((i) => i.question),
    answers,
  );

  // Positionnement uniquement : n'écrit jamais la progression des cours
  const { error } = await createSupabaseAdminClient().rpc("record_express_quiz", { p_user_id: userId, p_score: score });
  if (error) captureError(error, { action: "submitExpressQuiz" });

  revalidatePath("/learn");
  return {
    ok: true,
    attemptId: attempt.data,
    score,
    total: items.length,
    results,
    suggestions: expressSuggestions(results, locale).map((s) => ({ title: s.title, href: `/learn/${s.firstCourseSlug}` })),
    message: error ? "Résultat affiché mais non enregistré. Réessayez plus tard." : undefined,
  };
}
