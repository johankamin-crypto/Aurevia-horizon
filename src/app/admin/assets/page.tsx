import Link from "next/link";
import { requireAdmin } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { CursorPagination, decodeCursor, encodeCursor, keysetFilter } from "@/components/pagination";
import { DemoBadge } from "@/components/data-value";
import { LABELS, PUBLISHED_STATUSES, type PublishedStatus } from "@/lib/domain/enums";
import { formatDateTime } from "@/lib/domain/dates";
import type { AssetRow } from "@/lib/db/types";

export const metadata = { title: "Fiches" };
const PAGE = 30;

const STATUS_COLORS: Record<PublishedStatus, string> = {
  draft: "bg-slate-100 text-slate-700",
  review: "bg-amber-50 text-amber-800",
  published: "bg-emerald-50 text-emerald-800",
  archived: "bg-slate-200 text-slate-500",
};

export default async function AdminAssetsPage({ searchParams }: { searchParams: Promise<{ status?: string; cursor?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  const status = (PUBLISHED_STATUSES as readonly string[]).includes(sp.status ?? "") ? (sp.status as PublishedStatus) : null;

  // Lecture admin directe (RLS is_admin) : jamais via le cache partagé
  const supabase = await createSupabaseServerClient();
  let query = supabase
    .from("assets")
    .select("id, name, isin, ticker, asset_class, market, published_status, is_demo, updated_at, created_at")
    .eq("origin", "editorial")
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(PAGE + 1);
  if (status) query = query.eq("published_status", status);
  const cursor = decodeCursor(sp.cursor);
  if (cursor) query = query.or(keysetFilter(cursor));

  const { data, error } = await query;
  const rows = (data ?? []) as AssetRow[];
  const page = rows.slice(0, PAGE);
  const last = page.at(-1);
  const nextCursor = rows.length > PAGE && last ? encodeCursor(last.created_at, last.id) : null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-semibold">Fiches actifs</h1>
        <Link href="/admin/assets/new" className="btn">
          + Nouvelle fiche
        </Link>
      </div>
      <div className="flex flex-wrap gap-2 text-sm">
        <Link href="/admin/assets" className={`rounded-full px-3 py-1 ${!status ? "bg-ink text-white" : "bg-white ring-1 ring-slate-200"}`}>
          Toutes
        </Link>
        {PUBLISHED_STATUSES.map((s) => (
          <Link key={s} href={`/admin/assets?status=${s}`} className={`rounded-full px-3 py-1 ${s === status ? "bg-ink text-white" : "bg-white ring-1 ring-slate-200"}`}>
            {LABELS.publishedStatus[s]}
          </Link>
        ))}
      </div>

      {error && <p className="text-sm text-red-700">Chargement impossible.</p>}
      {page.length === 0 ? (
        <p className="card text-sm text-slate-500">Aucune fiche.</p>
      ) : (
        <ul className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white">
          {page.map((a) => (
            <li key={a.id}>
              <Link href={`/admin/assets/${a.id}`} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 hover:bg-slate-50">
                <div className="min-w-0">
                  <p className="flex items-center gap-2 font-medium">
                    {a.name} <DemoBadge show={a.is_demo} />
                  </p>
                  <p className="text-xs text-slate-500">
                    {[a.isin, a.ticker].filter(Boolean).join(" · ") || "Sans identifiant"} · {LABELS.assetClass[a.asset_class]} · {LABELS.market[a.market]} · modifiée{" "}
                    {formatDateTime(a.updated_at)}
                  </p>
                </div>
                <span className={`badge ${STATUS_COLORS[a.published_status]}`}>{LABELS.publishedStatus[a.published_status]}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <CursorPagination basePath="/admin/assets" nextCursor={nextCursor} hasPrevious={Boolean(cursor)} extraParams={{ status: status ?? undefined }} />
    </div>
  );
}
