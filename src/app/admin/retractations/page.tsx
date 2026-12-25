import { requireAdmin } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { markWithdrawalReviewed } from "./actions";

export const dynamic="force-dynamic";
export const metadata={title:"Rétractations",robots:{index:false,follow:false}};

type RequestRow={id:string;submitted_at:string;receipt_email:string;declaration:string;receipt_status:string;attempts:number;receipt_sent_at:string|null;reviewed_at:string|null};
export default async function AdminWithdrawalsPage() {
  await requireAdmin();
  const db=await createSupabaseServerClient();
  const {data,error}=await db.from("withdrawal_requests").select("id,submitted_at,receipt_email,declaration,receipt_status,attempts,receipt_sent_at,reviewed_at").order("reviewed_at",{ascending:true,nullsFirst:true}).order("submitted_at").limit(100);
  if(error) return <p role="alert">Registre indisponible. Vérifiez la migration avant toute mise en vente.</p>;
  const rows=(data??[]) as RequestRow[];
  return <section className="space-y-4">
    <h1 className="text-2xl font-semibold">Demandes de rétractation</h1>
    <p className="text-sm text-ink-soft">Priorité aux demandes non traitées. Vérifier le contrat et l'identité, traiter les effets contractuels et le remboursement applicable dans les délais, contrôler l'accusé. Un statut envoyé ne prouve pas la distribution finale. Aucun remboursement n'est automatisé.</p>
    {rows.length===0&&<p>Aucune demande.</p>}
    {rows.map(r=><article key={r.id} className="card space-y-2">
      <h2 className="font-semibold">{r.submitted_at} · {r.id}</h2>
      <pre className="whitespace-pre-wrap break-words text-sm">{r.declaration}</pre>
      <p className="text-sm">Accusé : {r.receipt_status} ({r.attempts} essai(s)) {r.receipt_sent_at??""}. {r.reviewed_at? `Revérification humaine : ${r.reviewed_at}`:"Non traité."}</p>
      {r.receipt_status!=="sent"&&<p role="note" className="text-sm text-red-700">Contrôler et envoyer l'accusé sur support durable si le prestataire n'a pas confirmé l'envoi.</p>}
      {!r.reviewed_at&&<form action={markWithdrawalReviewed}><input type="hidden" name="id" value={r.id}/><button type="submit" className="btn-secondary">Marquer comme examiné (sans remboursement)</button></form>}
    </article>)}
  </section>;
}
