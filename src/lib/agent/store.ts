import "server-only";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

/*
 * SEUL endroit du guide qui utilise la clé de service, pour deux écritures que le membre
 * ne doit jamais pouvoir faire lui-même :
 *   - enregistrer la réponse de l'IA (sinon il pourrait fabriquer une « réponse du guide ») ;
 *   - retirer une question restée sans réponse (sinon il pourrait annuler son décompte).
 * Aucune lecture de table ici : le journal, les révisions, les fiches, le profil et
 * l'historique sont lus avec le client de session (RLS), dans l'action du guide.
 */

export async function saveAgentReply(userId: string, questionId: number, content: string, flagged: boolean): Promise<void> {
  const { error } = await createSupabaseAdminClient().rpc("agent_save_reply", {
    p_user_id: userId,
    p_question_id: questionId,
    p_content: content,
    p_flagged: flagged,
  });
  if (error) throw error;
}

export async function releaseAgentQuestion(userId: string, questionId: number): Promise<{ error: unknown }> {
  const { error } = await createSupabaseAdminClient().rpc("agent_release_message", { p_user_id: userId, p_question_id: questionId });
  return { error };
}
