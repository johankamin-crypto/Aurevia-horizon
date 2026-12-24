"use server";

import { aiFeaturesEnabled } from "@/lib/agent/availability";
import { revalidatePath } from "next/cache";
import { generateText } from "ai";
import { requireUser } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { rateLimit } from "@/lib/connectors/rate-limit";
import { captureError, captureWarning } from "@/lib/connectors/monitoring";
import { localizedCourses, localizedGlossary } from "@/lib/learn/catalog";
import { getMyProgress } from "@/lib/learn/progress";
import { normalizeLearningProfile } from "@/lib/learn/path";
import { COURSE_CODES, type CourseCode } from "@/lib/domain/enums";
import { buildAgentInstructions } from "@/lib/agent/prompt";
import { reviewAgentReply } from "@/lib/agent/guard";
import {
  AGENT_DAILY_LIMIT,
  AGENT_HISTORY_MESSAGES,
  AGENT_MAX_OUTPUT_TOKENS,
  AGENT_MAX_QUESTION_CHARS,
  AGENT_MODEL,
  AGENT_RETENTION_DAYS,
  AGENT_TIMEOUT_MS,
} from "@/lib/agent/config";
import { getI18n } from "@/lib/i18n/server";
import { fmt } from "@/lib/i18n/config";
import type { ActionState } from "@/lib/actions";

/*
 * Agent pédagogique — tout se passe côté serveur :
 *  - le membre est celui de la session vérifiée ;
 *  - la question est d'abord RÉSERVÉE en base (quota quotidien + plafond global,
 *    agent_reserve_message) : sans réservation, aucun appel à l'IA ;
 *  - l'appel passe par Vercel AI Gateway (authentification OIDC du déploiement :
 *    aucune clé dans le code ni côté client) ;
 *  - la réponse est contrôlée (langage prescriptif) puis enregistrée par le rôle
 *    serveur (agent_save_reply) ; en cas d'échec de l'IA, la question est retirée
 *    et n'est pas décomptée (agent_release_message).
 */

type Role = "user" | "assistant";

export async function askGuide(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { userId, profile } = await requireUser("/guide");
  const { t, locale } = await getI18n();
  const C = t.guide.chat;

  if (!aiFeaturesEnabled()) return { ok: false, message: C.comingSoonText };

  const raw = formData.get("question");
  const question = typeof raw === "string" ? raw.trim() : "";
  if (!question) return { ok: false };
  if (question.length > AGENT_MAX_QUESTION_CHARS) return { ok: false, message: C.tooLong };

  const burst = await rateLimit("agent", userId);
  if (!burst.allowed) return { ok: false, message: C.rateLimited };

  // 1. Réservation en base (fait foi pour le quota)
  const supabase = await createSupabaseServerClient();
  const { data: reserved, error: reserveError } = await supabase.rpc("agent_reserve_message", { p_content: question });
  if (reserveError) {
    if (reserveError.message?.includes("AUREVIA_AGENT_QUOTA")) return { ok: false, message: fmt(C.quota, { limit: AGENT_DAILY_LIMIT }) };
    if (reserveError.message?.includes("AUREVIA_AGENT_BUSY")) return { ok: false, message: C.busy };
    if (reserveError.message?.includes("AUREVIA_AGENT_INVALID")) return { ok: false, message: C.tooLong };
    captureError(reserveError, { action: "askGuide.reserve" });
    return { ok: false, message: C.failed };
  }
  const questionId = Number((reserved as { id?: number } | null)?.id);
  const admin = createSupabaseAdminClient();

  try {
    // 2. Contexte : profil d'apprentissage, cours validés, derniers échanges
    const since = new Date(Date.now() - AGENT_RETENTION_DAYS * 86_400_000).toISOString();
    const [learningRes, historyRes, progress] = await Promise.all([
      supabase.from("learning_profiles").select("knowledge, interests, situation").maybeSingle(),
      supabase
        .from("agent_messages")
        .select("id, role, content")
        .gte("created_at", since)
        .lt("id", questionId)
        .order("id", { ascending: false })
        .limit(AGENT_HISTORY_MESSAGES),
      getMyProgress(userId),
    ]);

    const completed = COURSE_CODES.filter((c) => progress.get(c)?.completed) as CourseCode[];
    const instructions = buildAgentInstructions({
      locale,
      level: profile.self_declared_level,
      profile: normalizeLearningProfile(learningRes.data),
      completed,
      courses: localizedCourses(locale).map((c) => ({
        code: c.code,
        slug: c.slug,
        title: c.title,
        minutes: c.minutes,
        summary: c.summary,
        keyPoints: c.keyPoints,
        limits: c.limits,
      })),
      glossary: localizedGlossary(locale).map((g) => ({ term: g.term, definition: g.definition })),
      today: new Date().toISOString().slice(0, 10),
    });

    const history = ((historyRes.data ?? []) as Array<{ role: Role; content: string }>).reverse();
    // L'historique doit commencer par une question de l'utilisateur
    while (history.length && history[0]!.role !== "user") history.shift();

    const result = await generateText({
      model: AGENT_MODEL,
      instructions,
      messages: [...history.map((m) => ({ role: m.role, content: m.content })), { role: "user" as const, content: question }],
      maxOutputTokens: AGENT_MAX_OUTPUT_TOKENS,
      temperature: 0.3,
      maxRetries: 1,
      abortSignal: AbortSignal.timeout(AGENT_TIMEOUT_MS),
    });

    // 3. Contrôle de conformité, puis enregistrement par le rôle serveur
    const reviewed = reviewAgentReply(result.text, C.flaggedReply);
    if (reviewed.flagged) captureWarning("agent reply replaced", { terms: reviewed.terms.join(",") });
    const { error: saveError } = await admin.rpc("agent_save_reply", {
      p_user_id: userId,
      p_question_id: questionId,
      p_content: reviewed.text,
      p_flagged: reviewed.flagged,
    });
    if (saveError) throw saveError;
  } catch (error) {
    captureError(error, { action: "askGuide.generate" });
    // La question n'est pas décomptée si l'IA n'a pas répondu
    const { error: releaseError } = await admin.rpc("agent_release_message", { p_user_id: userId, p_question_id: questionId });
    if (releaseError) captureError(releaseError, { action: "askGuide.release" });
    revalidatePath("/guide");
    return { ok: false, message: C.failed };
  }

  revalidatePath("/guide");
  return { ok: true };
}

/** Efface tout l'historique du membre (politique RLS « delete own »). */
export async function clearGuide(): Promise<void> {
  const { userId } = await requireUser("/guide");
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("agent_messages").delete().eq("user_id", userId);
  if (error) captureError(error, { action: "clearGuide" });
  revalidatePath("/guide");
}
