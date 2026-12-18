import Link from "next/link";
import { requireAdmin } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getRedis } from "@/lib/connectors/redis";
import { formatDateTime, formatIsoDate } from "@/lib/domain/dates";

export const metadata = { title: "Alertes" };

/**
 * Suivi du moteur d'alertes — AGRÉGATS UNIQUEMENT.
 * Les chiffres viennent de admin_alert_metrics() / admin_alert_daily() (is_admin() vérifié en base),
 * qui ne renvoient ni identifiant de membre, ni adresse e-mail, ni contenu de journal.
 */

interface Metrics {
  period_days: number;
  email_by_status: Record<string, number>;
  email_by_type: Record<string, number>;
  in_app_events: number;
  duplicate_hits: number;
  backlog: { pending: number; pending_due: number; oldest_pending_minutes: number | null; processing: number; stuck: number; retrying: number };
  last_batch: { batch_id: string | null; claimed_at: string | null; size: number; by_status: Record<string, number> } | null;
  exclusions: { hard_bounce: number; complaint: number; opt_out: number };
}

interface DailyRow {
  day: string;
  created: number;
  sent: number;
  failed: number;
  suppressed: number;
  cancelled: number;
  skipped_duplicate: number;
  duplicate_hits: number;
  in_app: number;
}

const TYPE_LABELS: Record<string, string> = {
  monthly_digest: "Récapitulatif mensuel",
  daily_brief: "Brief quotidien",
  asset_event: "Événement de fiche",
  onboarding_welcome: "Bienvenue",
};

const PERIODS = [7, 30, 90] as const;
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

async function heartbeat(job: string): Promise<{ at: string; ok: boolean; durationMs: number; result?: Record<string, unknown> } | null> {
  try {
    const raw = await getRedis().exec<string | null>(["GET", `ah:jobs:last:${job}`]);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

const n = (v: number | null | undefined) => (typeof v === "number" ? v.toLocaleString("fr-FR") : "—");

export default async function AdminAlertsPage({ searchParams }: { searchParams: Promise<{ days?: string; before?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  const days = PERIODS.find((p) => String(p) === sp.days) ?? 7;
  const tomorrow = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);
  const before = sp.before && DAY_RE.test(sp.before) && sp.before <= tomorrow ? sp.before : tomorrow;

  const supabase = await createSupabaseServerClient();
  const [metricsRes, dailyRes, plan, dispatch] = await Promise.all([
    supabase.rpc("admin_alert_metrics", { p_days: days }),
    supabase.rpc("admin_alert_daily", { p_before: before, p_days: 14 }),
    heartbeat("alerts-plan"),
    heartbeat("alerts-dispatch"),
  ]);

  if (metricsRes.error || dailyRes.error) {
    return <p className="card text-sm text-red-700">Métriques indisponibles.</p>;
  }
  const m = metricsRes.data as Metrics;
  const daily = (dailyRes.data ?? []) as DailyRow[];
  const s = m.email_by_status;
  const olderBefore = daily.at(-1)?.day;
  const newerBefore = new Date(Date.parse(before) + 14 * 86_400_000).toISOString().slice(0, 10);

  const tiles: Array<[string, string, string?]> = [
    ["Envoyés", n(s.sent ?? 0)],
    ["Échecs définitifs", n(s.failed ?? 0), (s.failed ?? 0) > 0 ? "text-red-700" : undefined],
    ["Doublons évités", n((s.skipped_duplicate ?? 0) + m.duplicate_hits)],
    ["Exclus (rebond, plainte, désabonnement)", n(s.suppressed ?? 0)],
    ["Annulés (plus rien à envoyer)", n(s.cancelled ?? 0)],
    ["Événements consignés (in-app)", n(m.in_app_events)],
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-semibold">Alertes</h1>
        <div className="flex gap-2 text-sm">
          {PERIODS.map((p) => (
            <Link key={p} href={`/admin/alerts?days=${p}`} className={`rounded-full px-3 py-1 ${p === days ? "bg-ink text-white" : "bg-white ring-1 ring-slate-200"}`}>
              {p} jours
            </Link>
          ))}
        </div>
      </div>
      <p className="text-sm text-ink-soft">Agrégats uniquement : aucun membre, aucune adresse, aucun contenu de journal n&apos;est affiché ici.</p>

      <section className="grid gap-4 sm:grid-cols-3">
        {tiles.map(([label, value, cls]) => (
          <div key={label} className="card">
            <p className="text-xs text-slate-500">{label}</p>
            <p className={`mt-1 text-2xl font-semibold tabular-nums ${cls ?? ""}`}>{value}</p>
          </div>
        ))}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card space-y-2">
          <h2 className="font-semibold">File d&apos;attente</h2>
          <dl className="grid grid-cols-2 gap-y-1 text-sm">
            <dt className="text-slate-500">En attente</dt>
            <dd className="text-right tabular-nums">{n(m.backlog.pending)}</dd>
            <dt className="text-slate-500">Dont prêtes à partir</dt>
            <dd className="text-right tabular-nums">{n(m.backlog.pending_due)}</dd>
            <dt className="text-slate-500">En relance (backoff)</dt>
            <dd className="text-right tabular-nums">{n(m.backlog.retrying)}</dd>
            <dt className="text-slate-500">Plus ancienne en attente</dt>
            <dd className="text-right tabular-nums">{m.backlog.oldest_pending_minutes === null ? "—" : `${n(m.backlog.oldest_pending_minutes)} min`}</dd>
            <dt className="text-slate-500">En cours d&apos;envoi</dt>
            <dd className="text-right tabular-nums">{n(m.backlog.processing)}</dd>
            <dt className="text-slate-500">Bloquées &gt; 10 min</dt>
            <dd className={`text-right tabular-nums ${m.backlog.stuck > 0 ? "text-red-700" : ""}`}>{n(m.backlog.stuck)}</dd>
          </dl>
        </section>

        <section className="card space-y-2">
          <h2 className="font-semibold">Dernières exécutions</h2>
          <ul className="space-y-1 text-sm">
            {(
              [
                ["Planification (alerts-plan)", plan],
                ["Envoi (alerts-dispatch)", dispatch],
              ] as const
            ).map(([label, hb]) => (
              <li key={label} className="flex flex-wrap justify-between gap-2">
                <span>{label}</span>
                <span className={hb && !hb.ok ? "text-red-700" : "text-slate-600"}>
                  {hb ? `${formatDateTime(hb.at)} · ${hb.ok ? "OK" : "ÉCHEC"} · ${Math.round(hb.durationMs / 100) / 10} s` : "Jamais exécutée"}
                </span>
              </li>
            ))}
          </ul>
          <h3 className="pt-2 text-sm font-semibold">Dernier lot d&apos;envoi</h3>
          {m.last_batch?.batch_id ? (
            <p className="text-sm">
              {formatDateTime(m.last_batch.claimed_at)} · {n(m.last_batch.size)} alerte(s) ·{" "}
              {Object.entries(m.last_batch.by_status)
                .map(([k, v]) => `${k} ${v}`)
                .join(", ")}
            </p>
          ) : (
            <p className="text-sm text-slate-500">Aucun lot pour le moment.</p>
          )}
        </section>

        <section className="card space-y-2">
          <h2 className="font-semibold">Exclusions e-mail</h2>
          <dl className="grid grid-cols-2 gap-y-1 text-sm">
            <dt className="text-slate-500">Rebonds durs</dt>
            <dd className="text-right tabular-nums">{n(m.exclusions.hard_bounce)}</dd>
            <dt className="text-slate-500">Plaintes (indésirable)</dt>
            <dd className="text-right tabular-nums">{n(m.exclusions.complaint)}</dd>
            <dt className="text-slate-500">Désabonnements</dt>
            <dd className="text-right tabular-nums">{n(m.exclusions.opt_out)}</dd>
          </dl>
        </section>

        <section className="card space-y-2">
          <h2 className="font-semibold">Par type ({days} jours)</h2>
          <ul className="space-y-1 text-sm">
            {Object.keys(TYPE_LABELS).map((t) => (
              <li key={t} className="flex justify-between">
                <span>{TYPE_LABELS[t]}</span>
                <span className="tabular-nums">{n(m.email_by_type[t] ?? 0)}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="card space-y-3">
        <h2 className="font-semibold">Activité quotidienne (UTC)</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-right text-sm">
            <thead className="text-xs uppercase text-slate-500">
              <tr>
                <th className="py-1 text-left">Jour</th>
                <th>Créées</th>
                <th>Envoyées</th>
                <th>Échecs</th>
                <th>Exclues</th>
                <th>Annulées</th>
                <th>Doublons évités</th>
                <th>In-app</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums">
              {daily.map((d) => (
                <tr key={d.day}>
                  <td className="py-1 text-left">{formatIsoDate(d.day)}</td>
                  <td>{n(d.created)}</td>
                  <td>{n(d.sent)}</td>
                  <td className={d.failed > 0 ? "text-red-700" : ""}>{n(d.failed)}</td>
                  <td>{n(d.suppressed)}</td>
                  <td>{n(d.cancelled)}</td>
                  <td>{n(Number(d.skipped_duplicate) + Number(d.duplicate_hits))}</td>
                  <td>{n(d.in_app)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <nav className="flex justify-between text-sm">
          {before < tomorrow ? (
            <Link href={`/admin/alerts?days=${days}&before=${newerBefore > tomorrow ? tomorrow : newerBefore}`} className="btn-secondary">
              ← Plus récent
            </Link>
          ) : (
            <span />
          )}
          {olderBefore && (
            <Link href={`/admin/alerts?days=${days}&before=${olderBefore}`} className="btn-secondary">
              Plus ancien →
            </Link>
          )}
        </nav>
      </section>
    </div>
  );
}
