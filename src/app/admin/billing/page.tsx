import Link from "next/link";
import { requireAdmin } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { formatDateTime } from "@/lib/domain/dates";
import type { BillingEventRow } from "@/lib/db/types";

export const metadata = { title: "Flux Stripe" };
const STATUSES = ["all", "failed", "processing", "processed", "ignored"] as const;

export default async function AdminBillingPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  const status = (STATUSES as readonly string[]).includes(sp.status ?? "") ? sp.status! : "all";

  const supabase = await createSupabaseServerClient();
  let query = supabase
    .from("billing_events")
    .select("id, provider, provider_event_id, event_type, status, processed_at, received_at, attempts, error_message")
    .order("received_at", { ascending: false })
    .limit(100);
  if (status !== "all") query = query.eq("status", status);
  const { data } = await query;
  const rows = (data ?? []) as BillingEventRow[];

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Webhooks Stripe</h1>
      <p className="text-sm text-ink-soft">100 derniers événements. Les échecs sont rejoués automatiquement par Stripe puis réconciliés chaque heure.</p>
      <div className="flex flex-wrap gap-2 text-sm">
        {STATUSES.map((s) => (
          <Link key={s} href={`/admin/billing?status=${s}`} className={`rounded-full px-3 py-1 ${s === status ? "bg-ink text-white" : "bg-white ring-1 ring-slate-200"}`}>
            {s}
          </Link>
        ))}
      </div>
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-3 py-2">Reçu</th>
              <th className="px-3 py-2">Type</th>
              <th className="px-3 py-2">Statut</th>
              <th className="px-3 py-2">Essais</th>
              <th className="px-3 py-2">Erreur</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="px-3 py-2">{formatDateTime(r.received_at)}</td>
                <td className="px-3 py-2">
                  {r.event_type}
                  <br />
                  <code className="text-xs text-slate-500">{r.provider_event_id}</code>
                </td>
                <td className="px-3 py-2">{r.status}</td>
                <td className="px-3 py-2 tabular-nums">{r.attempts}</td>
                <td className="px-3 py-2 text-xs text-red-700">{r.error_message ?? ""}</td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={5} className="px-3 py-6 text-center text-slate-500">
                  Aucun événement.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
