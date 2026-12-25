import "server-only";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

// Le serveur seul réserve le budget collectif, en se basant sur le userId
// de la session vérifiée. Aucune lecture de données personnelles par rôle service.
export async function reserveAgentQuestion(userId: string, content: string) {
  return createSupabaseAdminClient().rpc("agent_reserve_message_v3", { p_user_id: userId, p_content: content });
}

export async function saveAgentReply(userId: string, questionId: number, content: string, flagged: boolean): Promise<void> {
  const { error } = await createSupabaseAdminClient().rpc("agent_save_reply_v3", {
    p_user_id: userId, p_question_id: questionId, p_content: content, p_flagged: flagged,
  });
  if (error) throw error;
}

export async function releaseAgentQuestion(userId: string, questionId: number): Promise<{ error: unknown }> {
  const { error } = await createSupabaseAdminClient().rpc("agent_release_message_v3", { p_user_id: userId, p_question_id: questionId });
  return { error };
}
