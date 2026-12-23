import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { sanitizeQuery } from "@/lib/assets/catalog-filters";
import { formatIsoDate } from "@/lib/domain/dates";
import { setReferencePea } from "./actions";

export const metadata: Metadata = { title: "Référentiel PEA" };

const PAGE = 40;

/**
 * Marquage « PEA vérifié » des ETF du référentiel (zone euro).
 * Le registre ESMA ne dit rien de l'éligibilité : l'admin la confirme après lecture
 * de la documentation de l'émetteur. Chaque changement est tracé dans le journal d'audit.
 */
export default async function AdminReferencePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; f?: string; page?: string; error?: string }>;
}) {
  await requireAdmin();
  const sp = await searchParams;
  const q = sanitizeQuery(sp.q);
  const filter = sp.f === "verified" ? "verified" : sp.f === "all" ? "all" : "suggested";
  const page = Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1);

  const supabase = await createSupabaseServerClient();
  let query = supabase
    .from("reference_instruments")
    .select("id, isin, name, venues, pea_eligible, pea_verified_at", { count: "exact" })
    .eq("market", "EU")
    .eq("is_active", true)
    .order("name")
    .range((page - 1) * PAGE, page * PAGE - 1);
  if (filter === "verified") query = query.eq("pea_eligible", true);
  // Mot « PEA » isolé (pas « European ») et pas encore vérifié
  if (filter === "suggested") query = query.filter("name", "imatch", "(^|[^a-z])PEA([^a-z]|$)").eq("pea_eligible", false);
  if (q) query = query.or(`name.ilike."*${q}*",isin.ilike."*${q}*"`);
  const { data, count } = await query;
  const rows = (data ?? []) as Array<{ id: string; isin: string | null; name: string; venues: string[]; pea_eligible: boolean; pea_verified_at: string | null }>;
  const total = count ?? 0;
  const qs = (patch: Record<string, string | null>) => {
    const p = new URLSearchParams();
    const merged = { q: q ?? null, f: filter, page: String(page), ...patch };
    for (const [k, v] of Object.entries(merged)) if (v && !(k === "page" && v === "1") && !(k === "f" && v === "suggested")) p.set(k, v);
    const s = p.toString();
    return s ? `/admin/reference?${s}` : "/admin/reference";
  };
  const back = qs({});

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Référentiel : éligibilité PEA</h1>
        <p className="text-sm text-ink-soft">
          Le registre ESMA n&apos;indique pas l&apos;éligibilité au PEA. Marquez un ETF « PEA vérifié » seulement après avoir lu sa documentation
          (DIC / prospectus de l&apos;émetteur). Le badge apparaît dans le référentiel et la ligne du journal accepte alors l&apos;enveloppe PEA.
          Chaque changement est tracé dans le journal d&apos;audit.
        </p>
      </div>

      <nav className="flex flex-wrap gap-2">
        {(
          [
            ["suggested", "Suggestions (mot « PEA » dans le nom, non vérifiés)"],
            ["verified", "Déjà vérifiés"],
            ["all", "Tous"],
          ] as const
        ).map(([key, label]) => (
          <Link
            key={key}
            href={qs({ f: key, page: "1" })}
            aria-current={filter === key ? "page" : undefined}
            className={`rounded-full px-4 py-2 text-sm font-semibold ${filter === key ? "bg-gold-soft text-gold" : "bg-white text-ink-soft"}`}
          >
            {label}
          </Link>
        ))}
      </nav>

      <form method="get" action="/admin/reference" className="card flex flex-wrap items-end gap-3">
        <input type="hidden" name="f" value={filter} />
        <div className="min-w-0 flex-1">
          <label htmlFor="adm-q" className="label">
            Rechercher (nom ou ISIN)
          </label>
          <input id="adm-q" name="q" type="search" defaultValue={q ?? ""} className="field w-full" maxLength={80} />
        </div>
        <button className="btn" type="submit">
          Rechercher
        </button>
      </form>

      {sp.error && (
        <p role="alert" className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900">
          La modification a échoué. Réessayez.
        </p>
      )}

      <p className="text-sm text-slate-500">{total} ETF</p>

      <ul className="space-y-2">
        {rows.map((r) => (
          <li key={r.id} className="card flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="font-semibold">{r.name}</p>
              <p className="text-sm text-slate-500">
                <span className="font-mono">{r.isin}</span> · {r.venues.join(", ")}
                {r.pea_verified_at ? ` · vérifié le ${formatIsoDate(r.pea_verified_at)}` : ""}
              </p>
            </div>
            <form action={setReferencePea}>
              <input type="hidden" name="id" value={r.id} />
              <input type="hidden" name="value" value={r.pea_eligible ? "false" : "true"} />
              <input type="hidden" name="back" value={back} />
              <button type="submit" className={r.pea_eligible ? "btn-secondary" : "btn"}>
                {r.pea_eligible ? "Retirer « PEA vérifié »" : "Marquer « PEA vérifié »"}
              </button>
            </form>
          </li>
        ))}
      </ul>

      {total > PAGE && (
        <nav className="flex justify-between text-sm">
          {page > 1 ? <Link href={qs({ page: String(page - 1) })}>← Précédent</Link> : <span />}
          <span className="text-slate-500">
            Page {page} sur {Math.ceil(total / PAGE)}
          </span>
          {page * PAGE < total ? <Link href={qs({ page: String(page + 1) })}>Suivant →</Link> : <span />}
        </nav>
      )}
    </div>
  );
}
