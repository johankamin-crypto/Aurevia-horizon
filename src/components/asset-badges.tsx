import type { LifecycleStatus, LiquidityTier, Market } from "@/lib/domain/enums";
import { daysSince, formatIsoDate } from "@/lib/domain/dates";
import { fmt } from "@/lib/i18n/config";
import { getI18n } from "@/lib/i18n/server";

export async function EligibilityBadges({ peaEligible, market }: { peaEligible: boolean; market: Market }) {
  const { t } = await getI18n();
  return (
    <>
      {peaEligible && <span className="badge bg-blue-50 text-blue-800">PEA</span>}
      {market === "BRVM" && <span className="badge bg-orange-50 text-orange-800">{t.common.badges.brvmSgi}</span>}
    </>
  );
}

export async function LiquidityBadge({ tier }: { tier: LiquidityTier | null }) {
  const { t } = await getI18n();
  if (!tier) return <span className="badge bg-slate-100 text-slate-500">{t.common.badges.liquidityNone}</span>;
  const color = tier === "high" ? "bg-emerald-50 text-emerald-800" : tier === "medium" ? "bg-amber-50 text-amber-800" : "bg-red-50 text-red-800";
  const level = t.labels.liquidity[tier];
  return <span className={`badge ${color}`}>{fmt(t.common.badges.liquidity, { level: level.toLowerCase() }).replace(/^./, (c) => c.toUpperCase())}</span>;
}

export async function LifecycleBadge({ status }: { status: LifecycleStatus }) {
  const { t } = await getI18n();
  const color = status === "active" ? "bg-slate-100 text-slate-700" : status === "announced" ? "bg-sky-50 text-sky-800" : "bg-red-50 text-red-800";
  return <span className={`badge ${color}`}>{t.labels.lifecycle[status]}</span>;
}

/** Date de fraîcheur ; « À actualiser » au-delà de 120 jours, « En attente » si absente. */
export async function FreshnessLabel({ asOf }: { asOf: string | null }) {
  const { t, locale } = await getI18n();
  const age = daysSince(asOf);
  if (age === null) return <span className="text-xs italic text-slate-500">{t.common.badges.freshnessPending}</span>;
  return (
    <span className="text-xs text-slate-500">
      {fmt(t.common.badges.dataAsOf, { date: formatIsoDate(asOf, locale) })}
      {age > 120 && <span className="badge ml-2 bg-amber-50 text-amber-800">{t.common.badges.stale}</span>}
    </span>
  );
}
