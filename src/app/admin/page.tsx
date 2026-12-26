import Link from "next/link";
import { requireAdmin } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getMarketProvider } from "@/lib/connectors/market-data";

export const metadata = { title: "Tableau de bord" };

async function count(table: string, apply: (q: any) => any): Promise<number | null> {
  const supabase = await createSupabaseServerClient();
  const { count: n, error } = await apply(supabase.from(table).select("*", { count: "exact", head: true }));
  return error ? null : (n as number | null);
}

export default async function AdminDashboard() {
  await requireAdmin();
  const since = new Date(Date.now() - 7 * 86_400_000).toISOString();

  const [openReports, failedBilling, failedAlerts, sentAlerts, skippedAlerts] = await Promise.all([
    count("anomaly_reports", (q) => q.in("status", ["open", "in_review"])),
    count("billing_events", (q) => q.eq("status", "failed").gte("received_at", since)),
    count("alerts_log", (q) => q.eq("status", "failed").gte("created_at", since)),
    count("alerts_log", (q) => q.eq("status", "sent").gte("created_at", since)),
    count("alerts_log", (q) => q.eq("status", "skipped_duplicate").gte("created_at", since)),
  ]);

  const feeds = (["eu_etf", "equities", "brvm"] as const).map((f) => ({ feed: f, configured: getMarketProvider(f).isConfigured() }));
  const show = (n: number | null) => (n === null ? "—" : n.toLocaleString("fr-FR"));

  const tiles = [
    { label: "Signalements ouverts", value: show(openReports), href: "/admin/reports" },
    { label: "Webhooks Stripe en échec (7 j)", value: show(failedBilling), href: "/admin/billing?status=failed" },
    { label: "Alertes envoyées (7 j)", value: show(sentAlerts) },
    { label: "Alertes en échec (7 j)", value: show(failedAlerts) },
    { label: "Doublons évités (7 j)", value: show(skippedAlerts) },
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Santé de la plateforme</h1>
      <div className="grid gap-4 sm:grid-cols-3">
        {tiles.map((t) => (
          <div key={t.label} className="card">
            <p className="text-xs text-slate-500">{t.label}</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums">{t.value}</p>
            {t.href && (
              <Link href={t.href} className="mt-2 inline-block text-xs text-gold hover:underline">
                Voir →
              </Link>
            )}
          </div>
        ))}
      </div>
      <section className="card">
        <h2 className="mb-3 font-semibold">Flux de données de marché</h2>
        <ul className="space-y-1 text-sm">
          {feeds.map((f) => (
            <li key={f.feed} className="flex justify-between">
              <span>{f.feed}</span>
              <span className={f.configured ? "text-emerald-700" : "text-amber-700"}>
                {f.configured ? "Configuré" : "Non configuré (aucune donnée publiée)"}
              </span>
            </li>
          ))}
        </ul>
        <Link href="/admin/market-research" className="btn-secondary mt-4 inline-block">Agent de veille GARBA</Link>
      </section>
    </div>
  );
}
