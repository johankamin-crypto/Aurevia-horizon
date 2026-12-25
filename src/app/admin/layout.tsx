import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth/session";
import { NavLink } from "@/components/nav-link";

export const metadata: Metadata = { title: { default: "Admin", template: "%s · Admin" }, robots: { index: false, follow: false } };

/**
 * Espace d'administration interne (même application, rôle vérifié côté serveur).
 * Chaque page ET chaque action re-vérifient le rôle ; la RLS (is_admin()) reste
 * la barrière finale. Un non-admin reçoit une 404.
 */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return (
    <div className="space-y-6">
      <nav className="flex flex-wrap gap-2 rounded-3xl bg-white p-2 shadow-[0_5px_0_var(--color-bleu-soft)]" aria-label="Administration">
        {(
          [
            ["/admin", "Tableau de bord"],
            ["/admin/assets", "Fiches"],
            ["/admin/reference", "Référentiel PEA"],
            ["/admin/immobilier", "Immobilier"],
            ["/admin/reports", "Signalements"],
            ["/admin/alerts", "Alertes"],
            ["/admin/billing", "Flux Stripe"],
            ["/admin/retractations", "Rétractations"],
            ["/admin/audit", "Journal d'audit"],
          ] as const
        ).map(([href, label]) => (
          <NavLink key={href} href={href} exact={href === "/admin"}>
            {label}
          </NavLink>
        ))}
      </nav>
      {children}
    </div>
  );
}
