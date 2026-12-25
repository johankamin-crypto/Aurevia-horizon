import { realEstateScanEnabled } from "@/lib/agent/availability";
import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { PLATFORMS } from "@/lib/realestate/sources";
import { saveRealEstateProject, scanRealEstateNow, setRealEstateStatus } from "./actions";

export const metadata: Metadata = { title: "Immobilier" };

const STATUSES = [
  ["draft", "Brouillons"],
  ["published", "Publiés"],
  ["rejected", "Refusés"],
  ["archived", "Archivés"],
] as const;
type Status = (typeof STATUSES)[number][0];

const ERRORS: Record<string, string> = {
  prescriptive_language: "Publication refusée : le texte contient un terme injonctif ou une promesse de gain. Corrigez-le puis réessayez.",
  risks_json: "Publication refusée : indiquez au moins un risque concret.",
  invalid: "Formulaire invalide.",
  save: "L'enregistrement a échoué.",
  status: "Le changement de statut a échoué.",
  scan: "La recherche a échoué (voir les journaux).",
  ai_disabled: "Le robot est en pause jusqu'au lancement : il utilise le crédit IA (AI Gateway), pas encore acheté. Il nécessite une activation distincte du robot et la validation des sources.",
};

interface Row {
  id: string;
  platform: "bricks" | "tantiem";
  source_url: string;
  title: string;
  location: string | null;
  asset_type: string | null;
  product_type: string;
  announced_rate: string | null;
  duration: string | null;
  min_ticket: string | null;
  summary: string;
  risks: unknown;
  flagged: boolean;
  status: Status;
  detected_at: string;
}

export default async function AdminRealEstatePage({ searchParams }: { searchParams: Promise<{ status?: string; error?: string; ok?: string; scan?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  const view: Status = (STATUSES.map((s) => s[0]) as string[]).includes(sp.status ?? "") ? (sp.status as Status) : "draft";
  const supabase = await createSupabaseServerClient();
  const [{ data }, ...counts] = await Promise.all([
    supabase
      .from("real_estate_projects")
      .select("id, platform, source_url, title, location, asset_type, product_type, announced_rate, duration, min_ticket, summary, risks, flagged, status, detected_at")
      .eq("status", view)
      .order("detected_at", { ascending: false })
      .limit(50),
    ...STATUSES.map(([s]) => supabase.from("real_estate_projects").select("id", { count: "exact", head: true }).eq("status", s)),
  ]);
  const rows = (data ?? []) as Row[];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold">Immobilier — projets repérés</h1>
          <p className="max-w-2xl text-sm text-ink-soft">
            Le robot lit les pages publiques de Bricks et Tantiem et propose des brouillons rédigés par l&apos;IA. Rien n&apos;est publié sans votre validation ;
            la base refuse toute publication contenant une injonction, une promesse de gain ou aucun risque.
          </p>
        </div>
        {realEstateScanEnabled() ? (
          <form action={scanRealEstateNow}>
            <button type="submit" className="btn-secondary">
              Lancer une recherche maintenant
            </button>
          </form>
        ) : (
          <p className="max-w-xs rounded-md bg-paper px-3 py-2 text-xs text-ink-soft">
            Robot en pause jusqu&apos;au lancement (crédit IA non acheté) : aucun nouveau projet n&apos;est repéré d&apos;ici là.
          </p>
        )}
      </div>

      {sp.error && (
        <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-800">
          {ERRORS[sp.error] ?? "Erreur."}
        </p>
      )}
      {sp.ok && (
        <p role="status" className="rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          Modification enregistrée (tracée dans le journal d&apos;audit).
        </p>
      )}
      {sp.scan !== undefined && (
        <p role="status" className="rounded-md bg-paper px-3 py-2 text-sm text-ink">
          Résultat de la recherche (nouveaux brouillons / projets trouvés par plateforme ; « ! » = erreurs, souvent le crédit IA manquant) : {sp.scan || "—"}
        </p>
      )}

      <nav className="flex flex-wrap gap-2" aria-label="Statut">
        {STATUSES.map(([s, label], i) => (
          <Link key={s} href={`/admin/immobilier?status=${s}`} className={s === view ? "btn" : "btn-secondary"}>
            {label} ({counts[i]?.count ?? 0})
          </Link>
        ))}
      </nav>

      {rows.length === 0 ? (
        <p className="card text-sm text-ink-soft">Aucun projet dans cette catégorie.</p>
      ) : (
        <ul className="space-y-4">
          {rows.map((r) => {
            const risks = Array.isArray(r.risks) ? r.risks.filter((x): x is string => typeof x === "string") : [];
            return (
              <li key={r.id} id={`p-${r.id}`} className="card space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-soft">
                  <span>
                    {PLATFORMS[r.platform].name} · repéré le {new Date(r.detected_at).toLocaleDateString("fr-FR")}
                  </span>
                  <a href={r.source_url} target="_blank" rel="noopener noreferrer" className="font-bold text-gold underline">
                    Page source
                  </a>
                </div>
                {r.flagged && (
                  <p role="alert" className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900">
                    Terme injonctif ou promesse de gain détecté : corrigez le texte avant publication.
                  </p>
                )}
                <form action={saveRealEstateProject} className="grid gap-3 sm:grid-cols-2">
                  <input type="hidden" name="id" value={r.id} />
                  <input type="hidden" name="view" value={view} />
                  <label className="label sm:col-span-2">
                    Titre
                    <input name="title" defaultValue={r.title} required maxLength={200} className="field" />
                  </label>
                  <label className="label">
                    Lieu
                    <input name="location" defaultValue={r.location ?? ""} maxLength={200} className="field" />
                  </label>
                  <label className="label">
                    Type de bien
                    <input name="asset_type" defaultValue={r.asset_type ?? ""} maxLength={120} className="field" />
                  </label>
                  <label className="label">
                    Mécanisme
                    <select name="product_type" defaultValue={r.product_type} className="field">
                      <option value="obligations">Obligations (financement participatif)</option>
                      <option value="immobilier_fractionne">Immobilier fractionné</option>
                      <option value="autre">Autre</option>
                    </select>
                  </label>
                  <label className="label">
                    Taux annoncé par la plateforme
                    <input name="announced_rate" defaultValue={r.announced_rate ?? ""} maxLength={120} className="field" />
                  </label>
                  <label className="label">
                    Durée
                    <input name="duration" defaultValue={r.duration ?? ""} maxLength={120} className="field" />
                  </label>
                  <label className="label">
                    Ticket minimum
                    <input name="min_ticket" defaultValue={r.min_ticket ?? ""} maxLength={120} className="field" />
                  </label>
                  <label className="label sm:col-span-2">
                    Résumé factuel
                    <textarea name="summary" defaultValue={r.summary} required maxLength={2000} rows={4} className="field" />
                  </label>
                  <label className="label sm:col-span-2">
                    Risques (un par ligne)
                    <textarea name="risks" defaultValue={risks.join("\n")} maxLength={1200} rows={3} className="field" />
                  </label>
                  <div className="sm:col-span-2">
                    <button type="submit" className="btn-secondary">
                      Enregistrer les corrections
                    </button>
                  </div>
                </form>
                <div className="flex flex-wrap gap-2 border-t border-slate-200 pt-3">
                  {(
                    [
                      ["published", "Publier", "btn"],
                      ["rejected", "Refuser", "btn-secondary"],
                      ["archived", "Archiver", "btn-secondary"],
                      ["draft", "Remettre en brouillon", "btn-secondary"],
                    ] as const
                  )
                    .filter(([s]) => s !== r.status)
                    .map(([s, label, cls]) => (
                      <form key={s} action={setRealEstateStatus}>
                        <input type="hidden" name="id" value={r.id} />
                        <input type="hidden" name="status" value={s} />
                        <input type="hidden" name="view" value={view} />
                        <button type="submit" className={cls}>
                          {label}
                        </button>
                      </form>
                    ))}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
