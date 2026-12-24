import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth/session";
import { getI18n } from "@/lib/i18n/server";
import { GuideFab } from "@/components/guide-fab";
import { aiFeaturesEnabled } from "@/lib/agent/availability";

/** Espace membre : jamais proposé aux moteurs de recherche. */
export const metadata: Metadata = { robots: { index: false, follow: false } };

/** Toute la zone membre exige une session valide (vérifiée côté serveur). */
export default async function MemberLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await requireUser();
  const { t } = await getI18n();
  const B = t.common.memberBanners;
  return (
    <>
      {profile.subscription_status === "past_due" && (
        <p role="alert" className="mb-6 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900">
          {B.pastDue}{" "}
          <Link href="/account" className="font-semibold underline">
            {B.pastDueLink}
          </Link>
        </p>
      )}
      {!profile.onboarding_path && (
        <div role="note" className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gold/40 bg-gold-soft px-4 py-3">
          <p className="text-sm text-ink">
            <strong>{B.welcomeStrong}</strong> {B.welcome}
          </p>
          <Link href="/onboarding" className="btn">
            {B.choose}
          </Link>
        </div>
      )}
      {children}
      {aiFeaturesEnabled() && (
        <>
          {/* Réserve d'espace pour que le bouton flottant du guide ne recouvre jamais le bas de page */}
          <div aria-hidden="true" className="h-20" />
          <GuideFab label={t.guide.fab} />
        </>
      )}
    </>
  );
}
