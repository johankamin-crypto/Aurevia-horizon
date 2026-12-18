import "server-only";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

/**
 * Planification (cron « alerts-plan », toutes les heures) : met en file les
 * récapitulatifs mensuels et briefs quotidiens dus MAINTENANT, fuseau par fuseau.
 * Tout le calcul est fait en base, en un passage ensembliste, par tranches de
 * 2 000 membres (la fenêtre de 24 h laisse 24 passages pour rattraper un pic).
 */
const MAX_ROUNDS = 10;

export interface PlannerResult {
  digests: { users_due: number; created: number; skipped_duplicate: number; rounds: number; locked: boolean };
  briefs: { created: number; skipped_duplicate: number; locked: boolean };
}

export async function runPlanner(now: Date = new Date()): Promise<PlannerResult> {
  const db = createSupabaseAdminClient();
  const result: PlannerResult = {
    digests: { users_due: 0, created: 0, skipped_duplicate: 0, rounds: 0, locked: false },
    briefs: { created: 0, skipped_duplicate: 0, locked: false },
  };

  for (let round = 0; round < MAX_ROUNDS; round += 1) {
    const { data, error } = await db.rpc("enqueue_monthly_digests", { p_now: now.toISOString(), p_max_users: 2000 });
    if (error) throw new Error(`enqueue_monthly_digests: ${error.message}`);
    const r = data as { skipped?: string; users_due?: number; created?: number; skipped_duplicate?: number };
    if (r.skipped === "locked") {
      result.digests.locked = true; // une autre planification tourne déjà
      break;
    }
    result.digests.rounds += 1;
    result.digests.users_due += r.users_due ?? 0;
    result.digests.created += r.created ?? 0;
    result.digests.skipped_duplicate += r.skipped_duplicate ?? 0;
    if ((r.users_due ?? 0) < 2000) break; // tout ce qui était dû est traité
  }

  const { data: briefs, error: briefError } = await db.rpc("enqueue_daily_briefs", { p_now: now.toISOString(), p_max_users: 5000 });
  if (briefError) throw new Error(`enqueue_daily_briefs: ${briefError.message}`);
  const b = briefs as { skipped?: string; created?: number; skipped_duplicate?: number };
  result.briefs = { created: b.created ?? 0, skipped_duplicate: b.skipped_duplicate ?? 0, locked: b.skipped === "locked" };

  return result;
}
