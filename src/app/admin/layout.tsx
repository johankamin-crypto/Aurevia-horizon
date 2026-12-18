import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth/session";

export const metadata: Metadata = { title: { default: "Admin", template: "%s · Admin" } };

/**
 * Espace d'administration interne (même application, rôle vérifié côté serveur).
 * Chaque page ET chaque action re-vérifient le rôle ; la RLS (is_admin()) reste
 * la barrière finale. Un non-admin reçoit une 404.
 */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return (
    <div className="space-y-6">
      <nav className="flex flex-wrap gap-2 text-sm" aria-label="Administration">
        {(
          [
            ["/admin", "Tableau de bord"],
            ["/admin/assets", "Fiches"],
            ["/admin/reports", "Signalements"],
            ["/admin/alerts", "Alertes"],
            ["/admin/billing", "Flux Stripe"],
            ["/admin/audit", "Journal d'audit"],
          ] as const
        ).map(([href, label]) => (
          <Link key={href} href={href} className="rounded-full bg-white px-3 py-1 ring-1 ring-slate-200 hover:ring-gold">
            {label}
          </Link>
        ))}
      </nav>
      {children}
    </div>
  );
}
