import "server-only";
import { randomUUID } from "node:crypto";
import { alertGate } from "./eligibility";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { sendEmail, type EmailCategory } from "@/lib/connectors/email";
import { captureError } from "@/lib/connectors/monitoring";
import { optionalServerEnv } from "@/lib/env.server";
import { publicEnv } from "@/lib/env.public";
import { ONBOARDING_PATHS, type AccountWrapper, type Currency, type Horizon, type OnboardingPath } from "@/lib/domain/enums";
import {
  nextDateForDay,
  renderAssetEvent,
  renderDailyBrief,
  renderMonthlyDigest,
  renderRenewalReminder,
  renderCancellationConfirmation,
  renderWelcome,
  type DigestLine,
  type EmailContext,
  emailLocale,
  type EventLine,
  type RenderedEmail,
} from "./templates";
import { unsubscribeUrls } from "./unsubscribe";
import { billingNoticesEnabled } from "@/lib/billing/notices";
import { formatPrice, isoDateIn, previousDay } from "@/lib/billing/rules";

/**
 * Envoi (cron « alerts-dispatch », toutes les 5 min).
 *  - sous-lots pris en base avec FOR UPDATE SKIP LOCKED (plusieurs workers possibles) ;
 *  - débit limité (ALERTS_RATE_PER_SECOND, 8/s par défaut, sous la limite Resend de 10/s) ;
 *  - clé d'idempotence Resend = « alert-<id> » : un renvoi après crash est reconnu par Resend
 *    (en-tête idempotent-replayed) et journalisé « skipped_duplicate », jamais envoyé deux fois ;
 *  - contenu rendu À L'ENVOI depuis le journal (pas de montants stockés dans la file) ;
 *  - budget de temps : on ne prend un nouveau sous-lot que s'il peut être fini avant la limite.
 */

type Outcome = "sent" | "failed" | "deferred" | "suppressed" | "cancelled" | "skipped_duplicate";

interface ClaimedRow {
  id: string;
  user_id: string;
  event_type: string;
  dedup_key: string;
  payload_json: Record<string, unknown>;
  attempts: number;
  email: string | null;
  timezone: string;
  preferred_currency: string;
  opted_out: boolean;
  suppressed: boolean;
  /** Droit payant au moment du claim (migration 006) */
  entitled: boolean;
  /** Langue du membre (migration 007), repli « fr » côté SQL et côté gabarits */
  locale: string | null;
}

interface EntryRow {
  id: string;
  user_id: string;
  account_wrapper: AccountWrapper;
  horizon: Horizon;
  monthly_amount: number | string;
  monthly_currency: Currency;
  investment_day_of_month: number;
  alert_mode: string;
  is_active: boolean;
  assets: { name: string; is_demo: boolean } | Array<{ name: string; is_demo: boolean }> | null;
}

export interface DispatchStats {
  batchId: string;
  claimed: number;
  outcomes: Record<Outcome, number>;
  stoppedBy: "empty" | "time_budget" | "rate_limited";
}

const UUID_RE = /^[0-9a-f-]{36}$/i;
const ids = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string" && UUID_RE.test(x)) : []);

function intEnv(name: "ALERTS_BATCH_SIZE" | "ALERTS_RATE_PER_SECOND", fallback: number, max: number): number {
  const n = Number(optionalServerEnv(name));
  return Number.isInteger(n) && n > 0 ? Math.min(n, max) : fallback;
}

async function loadContext(rows: ClaimedRow[]) {
  const db = createSupabaseAdminClient();
  const needEntries = rows.filter((r) => r.event_type === "monthly_digest" || r.event_type === "daily_brief");
  const entryIds = [...new Set(needEntries.flatMap((r) => ids(r.payload_json.entry_ids)))];
  const userIds = [...new Set(needEntries.map((r) => r.user_id))];
  const digestUsers = [...new Set(rows.filter((r) => r.event_type === "monthly_digest").map((r) => r.user_id))];

  const [entriesRes, eventsRes, sentDigestsRes] = await Promise.all([
    entryIds.length
      ? db
          .from("investment_journal_entries")
          .select("id, user_id, account_wrapper, horizon, monthly_amount, monthly_currency, investment_day_of_month, alert_mode, is_active, assets(name, is_demo)")
          .in("id", entryIds)
      : Promise.resolve({ data: [], error: null }),
    userIds.length
      ? db
          .from("alerts_log")
          .select("user_id, payload_json, created_at")
          .eq("channel", "in_app")
          .eq("event_type", "asset_event")
          .in("user_id", userIds)
          .gte("created_at", new Date(Date.now() - 31 * 86_400_000).toISOString())
          .order("created_at", { ascending: false })
          .limit(2000)
      : Promise.resolve({ data: [], error: null }),
    digestUsers.length
      ? db
          .from("alerts_log")
          .select("id, user_id, payload_json")
          .eq("event_type", "monthly_digest")
          .eq("status", "sent")
          .in("user_id", digestUsers)
          .gte("created_at", new Date(Date.now() - 62 * 86_400_000).toISOString())
      : Promise.resolve({ data: [], error: null }),
  ]);
  for (const r of [entriesRes, eventsRes, sentDigestsRes]) if (r.error) throw new Error(r.error.message);

  const entries = new Map(((entriesRes.data ?? []) as EntryRow[]).map((e) => [e.id, e]));
  const events = new Map<string, Array<{ payload: Record<string, unknown>; at: string }>>();
  for (const ev of (eventsRes.data ?? []) as Array<{ user_id: string; payload_json: Record<string, unknown>; created_at: string }>) {
    const list = events.get(ev.user_id) ?? [];
    list.push({ payload: ev.payload_json, at: ev.created_at });
    events.set(ev.user_id, list);
  }
  // Couvertures déjà envoyées par D'AUTRES récapitulatifs (2e garde anti-doublon à l'envoi)
  const alreadySent = new Map<string, Array<{ id: string; covered: Set<string> }>>();
  for (const d of (sentDigestsRes.data ?? []) as Array<{ id: string; user_id: string; payload_json: { covered?: unknown } }>) {
    const list = alreadySent.get(d.user_id) ?? [];
    list.push({ id: d.id, covered: new Set(Array.isArray(d.payload_json.covered) ? (d.payload_json.covered as string[]) : []) });
    alreadySent.set(d.user_id, list);
  }
  return { entries, events, alreadySent };
}

type Context = Awaited<ReturnType<typeof loadContext>>;

function toLine(e: EntryRow, investmentDate: string): DigestLine {
  const asset = Array.isArray(e.assets) ? e.assets[0] : e.assets;
  return {
    entryId: e.id,
    assetName: asset?.name ?? "Actif indisponible",
    isDemo: Boolean(asset?.is_demo),
    wrapper: e.account_wrapper,
    horizon: e.horizon,
    amount: e.monthly_amount,
    currency: e.monthly_currency,
    investmentDate,
  };
}

function eventLines(ctx: Context, userId: string, sinceMs: number): EventLine[] {
  return (ctx.events.get(userId) ?? [])
    .filter((e) => Date.parse(e.at) >= sinceMs)
    .map((e) => ({
      assetName: String(e.payload.asset_name ?? "Fiche"),
      event: String(e.payload.event ?? ""),
      from: (e.payload.from as string | null) ?? null,
      to: (e.payload.to as string | null) ?? null,
      at: e.at,
    }));
}

/** Construit le message ou décide de ne rien envoyer. */
function build(row: ClaimedRow, ctx: Context, emailCtx: EmailContext): { email: RenderedEmail; category: EmailCategory } | { outcome: Outcome; error?: string } {
  const payload = row.payload_json;
  switch (row.event_type) {
    case "onboarding_welcome": {
      const path = (ONBOARDING_PATHS as readonly string[]).includes(String(payload.path)) ? (payload.path as OnboardingPath) : "direct";
      return { email: renderWelcome(path, emailCtx), category: "onboarding_welcome" };
    }
    case "asset_event": {
      return {
        email: renderAssetEvent(
          {
            assetId: String(payload.asset_id ?? ""),
            assetName: String(payload.asset_name ?? "Fiche"),
            event: String(payload.event ?? ""),
            from: (payload.from as string | null) ?? null,
            to: (payload.to as string | null) ?? null,
            at: typeof payload.changed_at === "string" ? payload.changed_at : new Date().toISOString(),
          },
          emailCtx,
        ),
        category: "asset_event",
      };
    }
    case "monthly_digest": {
      const covered = (Array.isArray(payload.covered) ? payload.covered : []) as string[];
      const others = (ctx.alreadySent.get(row.user_id) ?? []).filter((d) => d.id !== row.id);
      const lines: DigestLine[] = [];
      let alreadyCovered = 0;
      for (const key of covered) {
        const [entryId, date] = key.split("@");
        if (!entryId || !date) continue;
        if (others.some((d) => d.covered.has(key))) {
          alreadyCovered += 1;
          continue;
        }
        const e = ctx.entries.get(entryId);
        // Ligne supprimée, archivée ou passée dans un autre mode depuis la planification : on l'écarte
        if (!e || !e.is_active || e.alert_mode !== "monthly_digest" || e.user_id !== row.user_id) continue;
        lines.push(toLine(e, date));
      }
      if (!lines.length) return alreadyCovered > 0 ? { outcome: "skipped_duplicate" } : { outcome: "cancelled", error: "no_active_lines" };
      lines.sort((a, b) => a.investmentDate.localeCompare(b.investmentDate) || a.assetName.localeCompare(b.assetName));
      return {
        email: renderMonthlyDigest(
          { anchorDate: String(payload.anchor_date), timezone: row.timezone, lines, events: eventLines(ctx, row.user_id, Date.now() - 31 * 86_400_000) },
          emailCtx,
        ),
        category: "monthly_digest",
      };
    }
    case "daily_brief": {
      const localDate = String(payload.local_date);
      const lines = ids(payload.entry_ids)
        .map((id) => ctx.entries.get(id))
        .filter((e): e is EntryRow => Boolean(e && e.is_active && e.alert_mode === "daily_brief" && e.user_id === row.user_id))
        .map((e) => toLine(e, nextDateForDay(localDate, e.investment_day_of_month)));
      if (!lines.length) return { outcome: "cancelled", error: "no_active_lines" };
      return {
        email: renderDailyBrief({ localDate, timezone: row.timezone, lines, events: eventLines(ctx, row.user_id, Date.now() - 86_400_000) }, emailCtx),
        category: "daily_brief",
      };
    }
    case "renewal_reminder":
    case "cancellation_confirmation": {
      // Double sécurité : même déjà en file, rien ne part tant que l'interrupteur est coupé
      if (!billingNoticesEnabled()) return { outcome: "cancelled", error: "billing_notices_disabled" };
      const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);
      if (row.event_type === "renewal_reminder") {
        const periodEnd = num(payload.period_end);
        if (!periodEnd) return { outcome: "cancelled", error: "bad_payload" };
        // Montant affiché SEULEMENT s'il vient de l'aperçu de facture Stripe (remises et changements programmés inclus)
        const cents = payload.amount_source === "upcoming_invoice" ? num(payload.amount_cents) : null;
        const currency = typeof payload.currency === "string" ? payload.currency : null;
        const periodEndDate = isoDateIn(periodEnd, row.timezone);
        return {
          email: renderRenewalReminder(
            {
              periodEnd: periodEndDate,
              deadline: previousDay(periodEndDate),
              price: cents !== null && cents >= 0 && currency ? formatPrice(cents, currency, emailCtx.locale ?? "fr") : null,
            },
            emailCtx,
          ),
          category: "billing",
        };
      }
      const requested = num(payload.requested_at);
      const effective = num(payload.effective_at);
      if (!requested || !effective) return { outcome: "cancelled", error: "bad_payload" };
      return {
        email: renderCancellationConfirmation({ requestedOn: isoDateIn(requested, row.timezone), effectiveOn: isoDateIn(effective, row.timezone) }, emailCtx),
        category: "billing",
      };
    }
    default:
      return { outcome: "cancelled", error: `unknown_event_type:${row.event_type}` };
  }
}

async function processRow(row: ClaimedRow, ctx: Context): Promise<{ id: string; outcome: Outcome; error?: string; provider_id?: string }> {
  // Adresse, plan (free => annulée), désabonnement — voir eligibility.ts
  const gate = alertGate(row);
  if (gate || !row.email) return { id: row.id, ...(gate ?? { outcome: "suppressed" as const, error: "no_email" }) };

  const locale = emailLocale({ locale: row.locale });
  const urls = unsubscribeUrls(publicEnv.appUrl, row.user_id, optionalServerEnv("EMAIL_UNSUBSCRIBE_SECRET"), locale);
  const built = build(row, ctx, { appUrl: publicEnv.appUrl, unsubscribeUrl: urls.page, locale });
  if ("outcome" in built) return { id: row.id, outcome: built.outcome, error: built.error };

  const res = await sendEmail({
    to: row.email,
    subject: built.email.subject,
    html: built.email.html,
    text: built.email.text,
    category: built.category,
    idempotencyKey: `alert-${row.id}`,
    unsubscribeUrl: built.category === "onboarding_welcome" || built.category === "billing" ? undefined : (urls.oneClick ?? undefined),
  });
  switch (res.status) {
    case "sent":
      return { id: row.id, outcome: res.replayed ? "skipped_duplicate" : "sent", provider_id: res.providerMessageId ?? undefined };
    case "suppressed":
      return { id: row.id, outcome: "suppressed" };
    case "rate_limited":
      return { id: row.id, outcome: "deferred", error: "rate_limited" };
    case "failed":
      return { id: row.id, outcome: "failed", error: res.error };
  }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function runDispatch(opts: { timeBudgetMs?: number } = {}): Promise<DispatchStats> {
  if (optionalServerEnv("OUTBOUND_EMAIL_ENABLED") !== "true") throw new Error("outbound_email_disabled");
  const db = createSupabaseAdminClient();
  const batchId = randomUUID();
  const chunkSize = intEnv("ALERTS_BATCH_SIZE", 50, 500);
  const ratePerSecond = intEnv("ALERTS_RATE_PER_SECOND", 8, 50);
  const deadline = Date.now() + (opts.timeBudgetMs ?? 45_000);
  const stats: DispatchStats = {
    batchId,
    claimed: 0,
    outcomes: { sent: 0, failed: 0, deferred: 0, suppressed: 0, cancelled: 0, skipped_duplicate: 0 },
    stoppedBy: "empty",
  };

  // Temps nécessaire pour finir un sous-lot au débit autorisé (+ marge)
  const chunkDurationMs = Math.ceil(chunkSize / ratePerSecond) * 1000 + 3000;

  while (true) {
    if (Date.now() + chunkDurationMs > deadline) {
      stats.stoppedBy = "time_budget";
      break;
    }
    const { data, error } = await db.rpc("claim_alert_batch", { p_batch_id: batchId, p_limit: chunkSize });
    if (error) throw new Error(`claim_alert_batch: ${error.message}`);
    const rows = (data ?? []) as ClaimedRow[];
    if (!rows.length) break;
    stats.claimed += rows.length;

    let results: Array<{ id: string; outcome: Outcome; error?: string; provider_id?: string }>;
    try {
      const ctx = await loadContext(rows);
      results = [];
      let rateLimited = false;
      for (let i = 0; i < rows.length; i += ratePerSecond) {
        const started = Date.now();
        const group = rows.slice(i, i + ratePerSecond);
        if (rateLimited) {
          results.push(...group.map((r) => ({ id: r.id, outcome: "deferred" as const, error: "rate_limited" })));
          continue;
        }
        const groupResults = await Promise.all(
          group.map((row) =>
            processRow(row, ctx).catch((e: unknown) => {
              captureError(e, { where: "alerts.processRow", eventType: row.event_type });
              return { id: row.id, outcome: "failed" as const, error: e instanceof Error ? e.message : "exception" };
            }),
          ),
        );
        results.push(...groupResults);
        if (groupResults.some((r) => r.outcome === "deferred")) rateLimited = true; // 429 : on lève le pied
        const elapsed = Date.now() - started;
        if (elapsed < 1000 && i + ratePerSecond < rows.length) await sleep(1000 - elapsed);
      }
    } catch (e) {
      // Contexte illisible (base indisponible) : tout le sous-lot repart en file plus tard
      captureError(e, { where: "alerts.loadContext" });
      results = rows.map((r) => ({ id: r.id, outcome: "deferred" as const, error: "context_unavailable" }));
    }

    const { error: completeError } = await db.rpc("complete_alert_batch", { p_results: results });
    if (completeError) throw new Error(`complete_alert_batch: ${completeError.message}`); // les lignes seront reprises après 10 min
    for (const r of results) stats.outcomes[r.outcome] += 1;

    if (results.some((r) => r.error === "rate_limited")) {
      stats.stoppedBy = "rate_limited";
      break;
    }
    if (rows.length < chunkSize) break;
  }
  return stats;
}
