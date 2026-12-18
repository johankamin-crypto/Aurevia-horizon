import { EMPTY_VALUE } from "@/lib/domain/money";
import { fmt } from "@/lib/i18n/config";
import { getI18n } from "@/lib/i18n/server";

export type DataState = "available" | "pending_publication" | "indicative" | "missing";

/**
 * Affichage robuste d'une donnée de marché/fiche : jamais NaN, null ou crash.
 * - pending_publication : « En attente de publication » (traduit)
 * - indicative          : valeur + mention « Donnée indicative » (traduite)
 * - missing             : « — »
 */
export async function DataValue({ value, state, asOf }: { value?: string | null; state: DataState; asOf?: string | null }) {
  const { t } = await getI18n();
  if (state === "pending_publication") {
    return <span className="text-sm italic text-slate-500">{t.common.data.pendingPublication}</span>;
  }
  if (state === "missing" || !value) {
    return <span className="text-slate-400">{EMPTY_VALUE}</span>;
  }
  return (
    <span>
      {value}
      {state === "indicative" && <span className="badge ml-2 bg-amber-50 text-amber-800">{t.common.data.indicative}</span>}
      {asOf && <span className="ml-2 text-xs text-slate-500">{fmt(t.common.data.asOf, { date: asOf })}</span>}
    </span>
  );
}

export async function DemoBadge({ show }: { show: boolean }) {
  if (!show) return null;
  const { t } = await getI18n();
  return <span className="badge bg-violet-50 text-violet-700">{t.common.data.demo}</span>;
}
