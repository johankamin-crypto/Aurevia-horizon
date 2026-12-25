import { realEstateScanEnabled } from "@/lib/agent/availability";
import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { optionalServerEnv } from "@/lib/env.server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { syncSubscriptionFromStripe } from "@/lib/stripe/sync";
import { getMarketProvider, type MarketFeed } from "@/lib/connectors/market-data";
import { getRedis } from "@/lib/connectors/redis";
import { captureError } from "@/lib/connectors/monitoring";
import { runPlanner } from "@/lib/alerts/planner";
import { runDispatch } from "@/lib/alerts/dispatcher";
import { runRealEstateScan } from "@/lib/realestate/scan";
import { queueRenewalReminders } from "@/lib/billing/notices";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Tâches planifiées, appelées par un planificateur externe (cron-job.org en
 * préproduction — voir docs/planificateur-externe.md) ou par Vercel Cron (offre Pro).
 * Chaque appel doit porter « Authorization: Bearer $CRON_SECRET » (méthode GET).
 */

function authorized(request: Request): boolean {
  const secret = optionalServerEnv("CRON_SECRET");
  if (!secret) return false;
  const provided = request.headers.get("authorization") ?? "";
  const expected = `Bearer ${secret}`;
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

type JobResult = Record<string, unknown>;

const RETENTION_DAYS = 400;

const jobs: Record<string, () => Promise<JobResult>> = {
  /** Purge des journaux techniques (jamais admin_audit_logs, append-only). */
  async cleanup() {
    const db = createSupabaseAdminClient();
    const cutoff = new Date(Date.now() - RETENTION_DAYS * 86_400_000).toISOString();
    const billing = await db
      .from("billing_events")
      .delete({ count: "exact" })
      .in("status", ["processed", "ignored"])
      .lt("received_at", cutoff);
    const alerts = await db.from("alerts_log").delete({ count: "exact" }).lt("created_at", cutoff);
    if (billing.error) throw billing.error;
    if (alerts.error) throw alerts.error;
    // Échanges avec l'agent pédagogique : effacés après 30 jours (migration 011)
    const agent = await db.rpc("agent_purge_old");
    if (agent.error) throw agent.error;
    return { billingEventsDeleted: billing.count ?? 0, alertsDeleted: alerts.count ?? 0, agentMessagesDeleted: Number(agent.data ?? 0) };
  },

  /**
   * Réconciliation Stripe par lots de 50 (curseur Redis) : corrige toute dérive
   * (webhook perdu, traitements concurrents) sans jamais dépendre d'un clic.
   */
  async "stripe-reconcile"() {
    const db = createSupabaseAdminClient();
    const redis = getRedis();
    const cursorKey = "ah:cron:stripe-reconcile:cursor";
    const cursor = (await redis.exec<string | null>(["GET", cursorKey])) ?? "00000000-0000-0000-0000-000000000000";

    const { data, error } = await db
      .from("profiles")
      .select("id, stripe_subscription_id")
      .not("stripe_subscription_id", "is", null)
      .gt("id", cursor)
      .order("id")
      .limit(50);
    if (error) throw error;

    const rows = (data ?? []) as Array<{ id: string; stripe_subscription_id: string }>;
    let applied = 0;
    let failed = 0;
    for (const row of rows) {
      try {
        if ((await syncSubscriptionFromStripe(row.stripe_subscription_id, row.id)) === "applied") applied += 1;
      } catch (e) {
        failed += 1;
        captureError(e, { job: "stripe-reconcile", profileId: row.id });
      }
    }
    const last = rows.at(-1)?.id;
    await redis.exec(["SET", cursorKey, last ?? "00000000-0000-0000-0000-000000000000", "EX", 7 * 86_400]);
    return { scanned: rows.length, applied, failed, wrapped: !last };
  },

  /** Synchronisation des flux marchés (adaptateurs non configurés => aucun chiffre écrit). */
  async "market-sync"() {
    const feeds: MarketFeed[] = ["eu_etf", "equities", "brvm"];
    return Object.fromEntries(
      feeds.map((feed) => {
        const provider = getMarketProvider(feed);
        return [feed, provider.isConfigured() ? "configured_not_implemented" : "skipped_not_configured"];
      }),
    );
  },

  /** Planification des alertes dues (récapitulatifs mensuels, briefs) dans le fuseau de chaque membre. */
  async "alerts-plan"() {
    return { ...(await runPlanner()) };
  },

  /** Envoi par lots des alertes en file (idempotent, débit limité, reprise des bloquées). */
  async "alerts-dispatch"() {
    if (optionalServerEnv("OUTBOUND_EMAIL_ENABLED") !== "true") return { skipped: "outbound_email_disabled" };
    return { ...(await runDispatch({ timeBudgetMs: 45_000 })) };
  },

  /** Repérage des projets immobiliers (Bricks, Tantiem) : brouillons seulement, publiés par l'admin. */
  async "realestate-scan"() {
    if (!realEstateScanEnabled()) return { skipped: "ai_features_disabled" };
    return { platforms: await runRealEstateScan() };
  },

  /**
   * Rappel de reconduction des abonnements annuels (art. L215-1), une fois par jour.
   * Inactif tant que BILLING_NOTICES_ENABLED != "true" : ne lit même pas Stripe.
   */
  async "billing-notices"() {
    return { ...(await queueRenewalReminders()) };
  },

  /** Ancien nom (Brique 1) conservé pour compatibilité : alias de alerts-plan. */
  async "monthly-digest"() {
    return { ...(await runPlanner()) };
  },
};

/** Dernière exécution de chaque tâche (affichée dans /admin/alerts), conservée 30 jours. */
async function heartbeat(job: string, value: Record<string, unknown>) {
  try {
    await getRedis().exec(["SET", `ah:jobs:last:${job}`, JSON.stringify(value), "EX", 30 * 86_400]);
  } catch (e) {
    captureError(e, { where: "cron.heartbeat", job });
  }
}

export async function GET(request: Request, ctx: { params: Promise<{ job: string }> }) {
  if (!authorized(request)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { job } = await ctx.params;
  const run = Object.hasOwn(jobs, job) ? jobs[job] : undefined;
  if (!run) return NextResponse.json({ error: "unknown_job" }, { status: 404 });
  // La configuration d’un planificateur ne doit jamais provoquer de travail avant le feu vert.
  if (optionalServerEnv("CRON_JOBS_ENABLED") !== "true") {
    return NextResponse.json({ job, ok: true, skipped: "cron_jobs_disabled" });
  }

  const started = Date.now();
  try {
    const result = await run();
    await heartbeat(job, { at: new Date().toISOString(), ok: true, durationMs: Date.now() - started, result });
    return NextResponse.json({ job, ok: true, durationMs: Date.now() - started, result });
  } catch (error) {
    captureError(error, { job });
    await heartbeat(job, { at: new Date().toISOString(), ok: false, durationMs: Date.now() - started });
    return NextResponse.json({ job, ok: false }, { status: 500 });
  }
}
