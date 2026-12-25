import "server-only";
import type Stripe from "stripe";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { captureWarning } from "@/lib/connectors/monitoring";
import { getStripe } from "./server";
import { tierForPriceId } from "./plans";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ENTITLED = new Set(["active","trialing","past_due"]);
export type SyncOutcome = "applied" | "profile_not_found" | "ignored_stale_subscription" | "ignored_stale_observation";

/** Relit les états actuels chez Stripe, sans faire foi au payload ancien.
 * L'horodatage de début d'observation empêche une requête ancienne plus lente
 * d'écraser une observation récente sous verrou SQL. Aucun abonnement n'est
 * annulé/remboursé automatiquement si un client en possède plusieurs.
 */
export async function syncSubscriptionFromStripe(subscriptionId: string, userHint?: string | null): Promise<SyncOutcome> {
  const observedAt=new Date().toISOString();
  const stripe=getStripe();
  let subscription:Stripe.Subscription=await stripe.subscriptions.retrieve(subscriptionId);
  const customerId=typeof subscription.customer==="string"?subscription.customer:subscription.customer.id;
  const admin=createSupabaseAdminClient();
  // Un événement tardif sur un ancien abonnement terminé ne doit jamais
  // retirer un accès toujours ouvert par un autre abonnement valide.
  const current=await stripe.subscriptions.list({customer:customerId,status:"all",limit:100});
  if(current.has_more)throw new Error("Too many subscriptions to reconcile safely");
  const valid=current.data.filter(s=>ENTITLED.has(s.status)&&!!tierForPriceId(s.items.data[0]?.price?.id));
  if(valid.length>1){
    const {data:profile,error}=await admin.from("profiles").select("stripe_subscription_id").eq("stripe_customer_id",customerId).maybeSingle();
    if(error)throw error;
    captureWarning("Plusieurs abonnements Stripe ouvrent des droits : résolution humaine requise", {customerId,subscriptionCount:valid.length});
    subscription=valid.find(s=>s.id===profile?.stripe_subscription_id)??valid.sort((a,b)=>b.created-a.created||a.id.localeCompare(b.id))[0]!;
  }else if(valid.length===1){subscription=valid[0]!;}
  const priceId=subscription.items.data[0]?.price?.id??null;
  const paidTier=tierForPriceId(priceId);
  if(!paidTier&&ENTITLED.has(subscription.status))captureWarning("Prix Stripe inconnu : traité comme free",{subscriptionId:subscription.id,priceId});
  const hintCandidate=userHint??subscription.metadata?.supabase_user_id??null;
  const hint=hintCandidate&&UUID_RE.test(hintCandidate)?hintCandidate:null;
  const {data,error}=await admin.rpc("apply_stripe_subscription_v2",{
    p_customer_id:customerId,p_subscription_id:subscription.id,p_status:subscription.status,p_tier:paidTier??"free",p_user_hint:hint,p_observed_at:observedAt,
  });
  if(error)throw new Error(`apply_stripe_subscription_v2: ${error.message}`);
  return data as SyncOutcome;
}
