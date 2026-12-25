import "server-only";
import type Stripe from "stripe";
import { optionalServerEnv } from "@/lib/env.server";
import { publicEnv } from "@/lib/env.public";
import { MEDIATOR, LEGAL_UPDATED_AT } from "@/lib/legal/identity";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { configuredStripeMode, configuredStripeWebhookSecret, getStripe, stripeKeyForMode } from "@/lib/stripe/server";
import { syncSubscriptionFromStripe } from "@/lib/stripe/sync";
import { enabledBillingMode, validCheckoutPrice, blocksNewSubscription, type BillingMode, type Interval } from "./checkout-policy";
import { runReservedCheckout, type CheckoutAttempt as Attempt, type CheckoutInput, type CheckoutOutcome, type SessionView } from "./checkout-orchestrator";

export function checkoutMode():BillingMode|null{
 const mode = configuredStripeMode();
 return enabledBillingMode({
  enabled:optionalServerEnv("BILLING_CHECKOUT_ENABLED")==="true",
  mode:mode??undefined,
  key:stripeKeyForMode(mode),
  liveLegalReady:!!MEDIATOR&&!!configuredStripeWebhookSecret()&&optionalServerEnv("WITHDRAWAL_REQUESTS_ENABLED")==="true"&&optionalServerEnv("CRON_JOBS_ENABLED")==="true"&&optionalServerEnv("BILLING_NOTICES_ENABLED")==="true"&&optionalServerEnv("OUTBOUND_EMAIL_ENABLED")==="true"&&publicEnv.appUrl==="https://horizon.aureviabuild.fr",
 });
}
export async function assertPrice(priceId:string,interval:Interval,mode:BillingMode):Promise<void>{
 const price=await getStripe().prices.retrieve(priceId);
 if(!validCheckoutPrice(price,interval,mode))throw new Error("BILLING_PRICE_MISMATCH");
}
async function reserve(userId:string,customerId:string,priceId:string,interval:Interval,locale:"fr"|"en"|"es",mode:BillingMode):Promise<Attempt>{
 const {data,error}=await createSupabaseAdminClient().rpc("billing_reserve_checkout_v1",{
  p_user_id:userId,p_customer_id:customerId,p_price_id:priceId,p_interval:interval,p_locale:locale,p_app_url:publicEnv.appUrl,p_mode:mode,p_terms_version:LEGAL_UPDATED_AT,
 });
 if(error)throw error;
 if(!data)throw new Error("BILLING_RESERVATION_MISSING");
 return data as Attempt;
}
async function markOpen(a:Attempt,sessionId:string):Promise<void>{
 const {data,error}=await createSupabaseAdminClient().rpc("billing_mark_checkout_open_v1",{p_user_id:a.user_id,p_attempt_id:a.attempt_id,p_session_id:sessionId});
 if(error||data!==true)throw error??new Error("BILLING_RESERVATION_CHANGED");
}
async function close(a:Attempt,sessionId:string|null):Promise<void>{
 const {data,error}=await createSupabaseAdminClient().rpc("billing_close_checkout_v1",{p_user_id:a.user_id,p_attempt_id:a.attempt_id,p_session_id:sessionId});
 if(error||data!==true)throw error??new Error("BILLING_RESERVATION_CHANGED");
}
async function existingSubscription(customerId:string):Promise<boolean>{
 const page=await getStripe().subscriptions.list({customer:customerId,status:"all",limit:100});
 if(page.has_more)throw new Error("BILLING_TOO_MANY_SUBSCRIPTIONS");
 return page.data.some(sub=>blocksNewSubscription(sub.status));
}
async function findSession(a:Attempt):Promise<Stripe.Checkout.Session|null>{
 if(a.session_id)return getStripe().checkout.sessions.retrieve(a.session_id);
 // Réconciliation d'une création ayant éventuellement réussi avant le retour API.
 // Un seul identifiant stable, même après panne ou nouvelle fenêtre temporelle.
 const created=Math.floor(Date.parse(a.created_at)/1000)-120;
 for await(const session of getStripe().checkout.sessions.list({customer:a.customer_id,created:{gte:created},limit:100})){
  if(session.metadata?.ah_attempt_id===a.attempt_id)return session;
 }
 return null;
}
function view(session:Stripe.Checkout.Session):SessionView{
 return {
  id:session.id,customerId:typeof session.customer==="string"?session.customer:session.customer?.id??null,
  attemptId:session.metadata?.ah_attempt_id??null,livemode:session.livemode,
  status:session.status==="open"?"open":session.status==="complete"?"complete":session.status==="expired"?"expired":null,url:session.url,
  subscriptionId:typeof session.subscription==="string"?session.subscription:session.subscription?.id??null,
 };
}
export async function reservedCheckout(input:CheckoutInput):Promise<CheckoutOutcome>{
 return runReservedCheckout(input,{
  now:Date.now,mode:checkoutMode,termsVersion:LEGAL_UPDATED_AT,existingSubscription,assertPrice,
  reserve:i=>reserve(i.userId,i.customerId,i.priceId,i.interval,i.locale,i.mode),
  findSession:async a=>{const s=await findSession(a);return s?view(s):null;},
  markOpen,close,
  completedStillBlocks:async(a,subId)=>{
    const sub=await getStripe().subscriptions.retrieve(subId);
    await syncSubscriptionFromStripe(subId,a.user_id);
    return blocksNewSubscription(sub.status)||await existingSubscription(a.customer_id);
  },
  createSession:async(a,idempotencyKey)=>view(await getStripe().checkout.sessions.create({
   mode:"subscription",customer:a.customer_id,client_reference_id:a.user_id,
   line_items:[{price:a.price_id,quantity:1}],
   metadata:{ah_attempt_id:a.attempt_id,terms_version:a.terms_version},
   subscription_data:{metadata:{supabase_user_id:a.user_id,ah_attempt_id:a.attempt_id}},
   allow_promotion_codes:true,adaptive_pricing:{enabled:false},locale:a.checkout_locale,
   expires_at:Math.floor(Date.parse(a.expires_at)/1000),
   success_url:`${a.app_url}/account?checkout=success`,cancel_url:`${a.app_url}/account?checkout=cancel`,
  }, { idempotencyKey })),
 });
}
