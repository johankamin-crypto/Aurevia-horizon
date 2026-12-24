"use server";

import { aiFeaturesEnabled } from "@/lib/agent/availability";
import { revalidatePath } from "next/cache";
import { generateText } from "ai";
import { requireUser } from "@/lib/auth/session";
import { canUseFeature } from "@/lib/auth/entitlements";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { releaseAgentQuestion, saveAgentReply } from "@/lib/agent/store";
import { buildPortfolioFacts, type FactsEntry } from "@/lib/agent/facts";
import { rateLimit } from "@/lib/connectors/rate-limit";
import { captureError, captureWarning } from "@/lib/connectors/monitoring";
import { localizedCourses, localizedGlossary } from "@/lib/learn/catalog";
import { getMyProgress } from "@/lib/learn/progress";
import { normalizeLearningProfile } from "@/lib/learn/path";
import { COURSE_CODES, type CourseCode } from "@/lib/domain/enums";
import { buildAgentInstructions } from "@/lib/agent/prompt";
import { reviewAgentReply } from "@/lib/agent/guard";
import {
  agentDailyLimit,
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
 *  - la question est d'abord RÉSERVÉE en base (quota quotidien selon la formule + plafond
 *    global, agent_reserve_message_v2) : sans réservation, aucun appel à l'IA ;
 *  - toutes les LECTURES (profil, historique, journal, révisions, fiches) passent par le
 *    client de session, donc par la RLS : jamais par la clé de service ;
 *  - le journal n'est résumé que par des chiffres et des noms de fiches : la thèse
 *    personnelle et le critère de révision ne sont jamais lus ni transmis à l'IA ;
 *  - l'appel passe par Vercel AI Gateway (authentification OIDC du déploiement :
 *    aucune clé dans le code ni côté client) ;
 *  - la réponse est contrôlée (langage prescriptif) puis enregistrée par le rôle
 *    serveur (agent_save_reply, via src/lib/agent/store.ts) ; en cas d'échec de l'IA,
 *    la question est retirée et n'est pas décomptée (agent_release_message).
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
  const { data: reserved, error: reserveError } = await supabase.rpc("agent_reserve_message_v2", { p_content: question });
  if (reserveError) {
    if (reserveError.message?.includes("AUREVIA_AGENT_QUOTA")) return { ok: false, message: fmt(C.quota, { limit: agentDailyLimit(profile) }) };
    if (reserveError.message?.includes("AUREVIA_AGENT_BUSY")) return { ok: false, message: C.busy };
    if (reserveError.message?.includes("AUREVIA_AGENT_INVALID")) return { ok: false, message: C.tooLong };
    captureError(reserveError, { action: "askGuide.reserve" });
    return { ok: false, message: C.failed };
  }
  const questionId = Number((reserved as { id?: number } | null)?.id);

  try {
    // 2. Contexte : profil d'apprentissage, cours validés, derniers échanges
    const since = new Date(Date.now() - AGENT_RETENTION_DAYS * 86_400_000).toISOString();
    const [learningRes, historyRes, progress, entriesRes, lastReviewRes] = await Promise.all([
      supabase.from("learning_profiles").select("knowledge, interests, situation").maybeSingle(),
      supabase
        .from("agent_messages")
        .select("id, role, content")
        .gte("created_at", since)
        .lt("id", questionId)
        .order("id", { ascending: false })
        .limit(AGENT_HISTORY_MESSAGES),
      getMyProgress(userId),
      // Journal : chiffres déclarés et noms de fiches uniquement (jamais personal_thesis ni personal_review_trigger).
      // La RLS ne renvoie que les lignes du membre : un membre sans journal reçoit une liste vide.
      supabase
        .from("investment_journal_entries")
        .select("account_wrapper, monthly_amount, monthly_currency, is_active, horizon, assets(name, ticker)")
        .limit(200),
      supabase.from("journal_reviews").select("period_month").order("period_month", { ascending: false }).limit(1).maybeSingle(),
    ]);
    if (entriesRes.error) throw entriesRes.error;
    // Abonné, ou ancien abonné qui a encore des lignes (lecture seule) ; sinon : pas de résumé transmis
    const journalReadable = canUseFeature(profile, "journal") || (entriesRes.data?.length ?? 0) > 0;
    const portfolioFacts = journalReadable
      ? buildPortfolioFacts({
          entries: (entriesRes.data ?? []) as unknown as FactsEntry[],
          lastReviewMonth: (lastReviewRes.data as { period_month?: string } | null)?.period_month ?? null,
        })
      : undefined;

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
      portfolioFacts,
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
    await saveAgentReply(userId, questionId, reviewed.text, reviewed.flagged);
  } catch (error) {
    captureError(error, { action: "askGuide.generate" });
    // La question n'est pas décomptée si l'IA n'a pas répondu
    const { error: releaseError } = await releaseAgentQuestion(userId, questionId);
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
