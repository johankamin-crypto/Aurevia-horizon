import Link from "next/link";
import { requireAdmin } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { formatDateTime } from "@/lib/domain/dates";
import type { AuditLogRow } from "@/lib/db/types";

export const metadata = { title: "Journal d'audit" };
const PAGE = 50;

/** Lecture seule : la table est append-only (aucune modification possible, même par un admin). */
export default async function AdminAuditPage({ searchParams }: { searchParams: Promise<{ before?: string }> }) {
  await requireAdmin();
  const { before } = await searchParams;
  const beforeId = before && /^\d{1,18}$/.test(before) ? before : null;

  const supabase = await createSupabaseServerClient();
  let query = supabase
    .from("admin_audit_logs")
    .select("id, admin_id, action, target_type, target_id, payload_json, created_at")
    .order("id", { ascending: false })
    .limit(PAGE + 1);
  if (beforeId) query = query.lt("id", beforeId);

  const { data } = await query;
  const rows = (data ?? []) as AuditLogRow[];
  const page = rows.slice(0, PAGE);
  const next = rows.length > PAGE ? page.at(-1)?.id : null;

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Journal d&apos;audit</h1>
      <p className="text-sm text-ink-soft">Append-only : aucune entrée ne peut être modifiée ni supprimée.</p>
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-3 py-2">#</th>
              <th className="px-3 py-2">Date</th>
              <th className="px-3 py-2">Admin</th>
              <th className="px-3 py-2">Action</th>
              <th className="px-3 py-2">Cible</th>
              <th className="px-3 py-2">Détails</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {page.map((r) => (
              <tr key={r.id}>
                <td className="px-3 py-2 tabular-nums">{r.id}</td>
                <td className="px-3 py-2">{formatDateTime(r.created_at)}</td>
                <td className="px-3 py-2">
                  <code className="text-xs">{r.admin_id.slice(0, 8)}…</code>
                </td>
                <td className="px-3 py-2">{r.action}</td>
                <td className="px-3 py-2">
                  {r.target_type} <code className="text-xs">{r.target_id ?? "—"}</code>
                </td>
                <td className="px-3 py-2">
                  <code className="text-xs">{JSON.stringify(r.payload_json).slice(0, 160)}</code>
                </td>
              </tr>
            ))}
            {page.length === 0 && (
              <tr>
                <td colSpan={6} className="px-3 py-6 text-center text-slate-500">
                  Aucune entrée.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <nav className="flex justify-between text-sm">
        {beforeId ? (
          <Link href="/admin/audit" className="btn-secondary">
            ← Plus récentes
          </Link>
        ) : (
          <span />
        )}
        {next && (
          <Link href={`/admin/audit?before=${next}`} className="btn-secondary">
            Plus anciennes →
          </Link>
        )}
      </nav>
    </div>
  );
}
