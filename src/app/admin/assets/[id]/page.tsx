import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { holdingsToLines, metricsToLines, overlapsToLines, readHoldings, readMetrics, readOverlaps, readRisks, risksToLines } from "@/lib/assets/content";
import { PUBLICATION_CHECKS } from "@/lib/assets/publication";
import { formatDateTime } from "@/lib/domain/dates";
import { LABELS } from "@/lib/domain/enums";
import type { AssetDetailsRow, AssetRow, AuditLogRow } from "@/lib/db/types";
import { saveAsset } from "../actions";
import { AssetForm, type AssetFormDefaults } from "../asset-form";
import { AssetStatusForm } from "./status-form";

export const metadata = { title: "Édition de fiche" };

const num = (v: number | string | null | undefined) => (v === null || v === undefined ? "" : String(v));

export default async function EditAssetPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string }> }) {
  await requireAdmin();
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const { saved } = await searchParams;

  const supabase = await createSupabaseServerClient();
  const [assetRes, checksRes, auditRes, reportsRes] = await Promise.all([
    supabase.from("assets").select("*, asset_details(*)").eq("id", id).maybeSingle(),
    supabase.rpc("asset_publication_errors", { p_asset_id: id }),
    supabase
      .from("admin_audit_logs")
      .select("id, admin_id, action, target_type, target_id, payload_json, created_at")
      .eq("target_type", "asset")
      .eq("target_id", id)
      .order("id", { ascending: false })
      .limit(20),
    supabase
      .from("anomaly_reports")
      .select("id", { count: "exact", head: true })
      .eq("target_type", "asset")
      .eq("target_id", id)
      .in("status", ["open", "in_review"]),
  ]);

  if (!assetRes.data) notFound();
  const raw = assetRes.data as AssetRow & { asset_details: AssetDetailsRow | AssetDetailsRow[] | null };
  const a = raw;
  const d = Array.isArray(raw.asset_details) ? raw.asset_details[0] : raw.asset_details;
  const failing = new Set((checksRes.data as string[] | null) ?? []);
  const audit = (auditRes.data ?? []) as AuditLogRow[];

  const defaults: AssetFormDefaults = {
    name: a.name,
    isin: a.isin,
    ticker: a.ticker,
    asset_class: a.asset_class,
    market: a.market,
    currency: a.currency,
    pea_eligible: a.pea_eligible,
    is_demo: a.is_demo,
    lifecycle_status: a.lifecycle_status,
    liquidity_tier: a.liquidity_tier,
    source_url: a.source_url,
    data_as_of: a.data_as_of,
    analysis_horizons: a.analysis_horizons,
    ter_pct: num(d?.ter_pct),
    replication_type: d?.replication_type,
    distribution_policy: d?.distribution_policy,
    dividend_yield_gross_pct: num(d?.dividend_yield_gross_pct),
    dividend_yield_net_est_pct: num(d?.dividend_yield_net_est_pct),
    withholding_tax_note: d?.withholding_tax_note,
    thesis_summary: d?.thesis_summary,
    invalidation_rule: d?.invalidation_rule,
    invalidation_status: d?.invalidation_status,
    last_price: num(d?.last_price),
    last_price_as_of: d?.last_price_as_of,
    top_holdings_as_of: d?.top_holdings_as_of,
    risks_lines: risksToLines(readRisks(d?.risks_json)),
    metrics_lines: metricsToLines(readMetrics(d?.key_metrics_json)),
    holdings_lines: holdingsToLines(readHoldings(d?.top_holdings_json)),
    overlap_lines: overlapsToLines(readOverlaps(d?.overlap_benchmarks_json)),
  };

  return (
    <div className="space-y-6">
      <Link href="/admin/assets" className="text-sm text-slate-500 hover:text-ink">
        ← Fiches
      </Link>
      {saved === "created" && (
        <p role="status" className="rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          Brouillon créé (audité).
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-semibold">{a.name}</h1>
        <div className="flex gap-2 text-sm">
          {a.published_status === "published" && (
            <Link href={`/assets/${a.id}`} className="btn-secondary">
              Voir côté membre
            </Link>
          )}
          <Link href={`/admin/reports?target=${a.id}`} className="btn-secondary">
            Signalements ouverts : {reportsRes.count ?? "—"}
          </Link>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="card lg:col-span-2">
          <AssetForm action={saveAsset.bind(null, a.id)} defaults={defaults} submitLabel="Enregistrer les modifications" />
        </section>

        <aside className="space-y-6">
          <section className="card space-y-3">
            <h2 className="font-semibold">Workflow éditorial</h2>
            <AssetStatusForm assetId={a.id} current={a.published_status} publishable={failing.size === 0} />
          </section>

          <section className="card">
            <h2 className="mb-2 font-semibold">Contrôle avant publication</h2>
            {checksRes.error ? (
              <p className="text-sm text-red-700">Contrôle indisponible.</p>
            ) : (
              <ul className="space-y-1 text-sm">
                {PUBLICATION_CHECKS.map((c) => (
                  <li key={c.code} className={failing.has(c.code) ? "text-red-700" : "text-emerald-700"}>
                    {failing.has(c.code) ? "✗" : "✓"} {c.label}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="card">
            <h2 className="mb-2 font-semibold">Historique (audit)</h2>
            {audit.length === 0 ? (
              <p className="text-sm text-slate-500">Aucune entrée.</p>
            ) : (
              <ol className="space-y-2 text-xs">
                {audit.map((l) => (
                  <li key={l.id}>
                    <span className="text-slate-500">{formatDateTime(l.created_at)}</span> · <strong>{l.action}</strong>
                    {typeof l.payload_json.from === "string" && typeof l.payload_json.to === "string" && (
                      <>
                        {" "}
                        {LABELS.publishedStatus[l.payload_json.from as keyof typeof LABELS.publishedStatus] ?? l.payload_json.from} →{" "}
                        {LABELS.publishedStatus[l.payload_json.to as keyof typeof LABELS.publishedStatus] ?? l.payload_json.to}
                      </>
                    )}
                    {l.action === "asset.composition_update" && (
                      <span className="block text-slate-500">
                        Composition ({l.payload_json.actor === "system" ? "système" : "admin"}) : {String(l.payload_json.holdings_count_before ?? "—")} →{" "}
                        {String(l.payload_json.holdings_count_after ?? "—")} positions, au {String(l.payload_json.holdings_as_of_after ?? "—")}
                      </span>
                    )}
                    {typeof l.payload_json.note === "string" && <span className="block text-slate-500">« {l.payload_json.note} »</span>}
                  </li>
                ))}
              </ol>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
