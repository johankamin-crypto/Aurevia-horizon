import Link from "next/link";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { CursorPagination, decodeCursor, encodeCursor, keysetFilter } from "@/components/pagination";
import { LABELS, REPORT_STATUSES, type PublishedStatus, type ReportStatus } from "@/lib/domain/enums";
import { formatDateTime } from "@/lib/domain/dates";
import type { AnomalyReportRow } from "@/lib/db/types";
import { ReportStatusForm } from "./status-form";

export const metadata = { title: "Signalements" };
const PAGE = 25;

export default async function AdminReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; cursor?: string; target?: string }>;
}) {
  await requireAdmin();
  const sp = await searchParams;
  const status = (REPORT_STATUSES as readonly string[]).includes(sp.status ?? "") ? (sp.status as ReportStatus) : "open";
  const target = z.uuid().safeParse(sp.target).success ? sp.target! : null;

  const supabase = await createSupabaseServerClient();
  let query = supabase
    .from("anomaly_reports")
    .select("id, reporter_id, target_type, target_id, reason, description, status, created_at, resolved_at")
    .eq("status", status)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(PAGE + 1);
  if (target) query = query.eq("target_type", "asset").eq("target_id", target);
  const cursor = decodeCursor(sp.cursor);
  if (cursor) query = query.or(keysetFilter(cursor));

  const { data, error } = await query;
  const rows = (data ?? []) as AnomalyReportRow[];
  const page = rows.slice(0, PAGE);
  const last = page.at(-1);
  const nextCursor = rows.length > PAGE && last ? encodeCursor(last.created_at, last.id) : null;

  // Noms et statuts des fiches concernées (une seule requête pour la page)
  const assetIds = [...new Set(page.filter((r) => r.target_type === "asset").map((r) => r.target_id))];
  const assets = new Map<string, { name: string; published_status: PublishedStatus }>();
  if (assetIds.length) {
    const { data: rowsA } = await supabase.from("assets").select("id, name, published_status").in("id", assetIds);
    for (const a of (rowsA ?? []) as Array<{ id: string; name: string; published_status: PublishedStatus }>) assets.set(a.id, a);
  }

  const tab = (s: ReportStatus) => `/admin/reports?status=${s}${target ? `&target=${target}` : ""}`;

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Signalements</h1>
      {target && (
        <p className="text-sm">
          Filtré sur la fiche <strong>{assets.get(target)?.name ?? target.slice(0, 8)}</strong> ·{" "}
          <Link href={`/admin/reports?status=${status}`} className="text-gold underline">
            retirer le filtre
          </Link>
        </p>
      )}
      <div className="flex flex-wrap gap-2 text-sm">
        {REPORT_STATUSES.map((s) => (
          <Link key={s} href={tab(s)} className={`rounded-full px-3 py-1 ${s === status ? "bg-ink text-white" : "bg-white ring-1 ring-slate-200"}`}>
            {LABELS.reportStatus[s]}
          </Link>
        ))}
      </div>

      {error && <p className="text-sm text-red-700">Chargement impossible.</p>}
      {page.length === 0 ? (
        <p className="card text-sm text-slate-500">Aucun signalement dans cet état.</p>
      ) : (
        <ul className="space-y-3">
          {page.map((r) => {
            const asset = r.target_type === "asset" ? assets.get(r.target_id) : undefined;
            return (
              <li key={r.id} className="card space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <p>
                    <strong>{LABELS.reportReason[r.reason]}</strong> ·{" "}
                    {r.target_type === "asset" ? (
                      <>
                        Fiche{" "}
                        <Link href={`/admin/assets/${r.target_id}`} className="text-gold underline">
                          {asset?.name ?? "fiche supprimée"}
                        </Link>
                        {asset?.published_status === "published" && (
                          <>
                            {" "}
                            ·{" "}
                            <Link href={`/assets/${r.target_id}`} className="text-xs text-slate-500 underline">
                              vue membre
                            </Link>
                          </>
                        )}
                      </>
                    ) : (
                      <>
                        Cours <code>{r.target_id}</code> <span className="text-xs text-slate-500">(pages cours : Brique 3)</span>
                      </>
                    )}
                  </p>
                  <p className="text-xs text-slate-500">{formatDateTime(r.created_at)}</p>
                </div>
                {r.description && <p className="whitespace-pre-line text-sm">{r.description}</p>}
                <p className="text-xs text-slate-500">
                  Signalé par : {r.reporter_id ? `${r.reporter_id.slice(0, 8)}…` : "compte supprimé"}
                  {r.resolved_at && <> · clôturé le {formatDateTime(r.resolved_at)}</>}
                </p>
                <ReportStatusForm reportId={r.id} current={r.status} />
              </li>
            );
          })}
        </ul>
      )}
      <CursorPagination
        basePath="/admin/reports"
        nextCursor={nextCursor}
        hasPrevious={Boolean(cursor)}
        extraParams={{ status, target: target ?? undefined }}
      />
    </div>
  );
}
