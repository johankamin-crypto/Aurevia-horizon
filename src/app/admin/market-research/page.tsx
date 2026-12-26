import Link from "next/link";
import { requireAdmin } from "@/lib/auth/session";
import { loadMarketSnapshot,marketResearchEnabled } from "@/lib/market/service";
import { refreshResearch } from "./actions";
export default async function MarketResearchAdmin({searchParams}:{searchParams:Promise<{status?:string}>}){
  await requireAdmin();
  const [{status},snapshot]=await Promise.all([searchParams,loadMarketSnapshot()]);
  const enabled=marketResearchEnabled();
  return <div className="space-y-5">
    <h1 className="text-2xl">Agent de veille GARBA</h1>
    <p className="text-sm text-ink-soft">Collecte des métadonnées publiques SEC EDGAR, sans IA distante ni abonnement. Les derniers cours ne sont jamais extraits des graphiques externes.</p>
    <div className="card space-y-3">
      <p>Collecte : <strong>{enabled?"autorisée":"désactivée"}</strong></p>
      {status==="ok"&&<p role="status">Une collecte vérifiée a été effectuée.</p>}
      {status==="skipped"&&<p role="status">Collecte ignorée : configuration, délai ou cache partagé requis.</p>}
      {status==="failed"&&<p role="alert">La collecte n’a pas abouti. Aucun résultat n’a été inventé.</p>}
      {snapshot&&<p>Dernière tentative : {snapshot.scannedAt} · {snapshot.succeeded} succès · {snapshot.failed} échecs · {snapshot.filings.length} publications.</p>}
      <form action={refreshResearch}><button className="btn" type="submit" disabled={!enabled}>Collecter maintenant (5 émetteurs maximum)</button></form>
      <Link href="/marches" className="btn-secondary inline-block">Consulter la veille publique</Link>
    </div>
    <p className="text-sm text-ink-soft">L’agent n’active ni la facturation, ni les e-mails, ni les inscriptions. Le flux automatique de cotations commerciales reste désactivé tant que ses droits et son budget ne sont pas validés.</p>
  </div>;
}
