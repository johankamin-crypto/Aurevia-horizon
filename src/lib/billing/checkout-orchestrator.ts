import { checkoutReservationKey, type BillingMode, type Interval } from "./checkout-policy.ts";

export type CheckoutAttempt={
 user_id:string;attempt_id:string;customer_id:string;price_id:string;billing_interval:Interval;
 checkout_locale:"fr"|"en"|"es";app_url:string;mode:BillingMode;terms_version:string;
 expires_at:string;created_at:string;state:"creating"|"open"|"closed";session_id:string|null;
};
export type CheckoutInput={userId:string;customerId:string;priceId:string;interval:Interval;locale:"fr"|"en"|"es";mode:BillingMode};
export type CheckoutOutcome={kind:"url";url:string}|{kind:"portal"}|{kind:"pending"}|{kind:"disabled"};
export interface SessionView{
 id:string;customerId:string|null;attemptId:string|null;livemode:boolean;
 status:"open"|"complete"|"expired"|null;url:string|null;subscriptionId:string|null;
}
export interface CheckoutPorts{
 now:()=>number;mode:()=>BillingMode|null;termsVersion:string;
 existingSubscription:(customerId:string)=>Promise<boolean>;
 assertPrice:(price:string,interval:Interval,mode:BillingMode)=>Promise<void>;
 reserve:(input:CheckoutInput)=>Promise<CheckoutAttempt>;
 findSession:(attempt:CheckoutAttempt)=>Promise<SessionView|null>;
 markOpen:(attempt:CheckoutAttempt,id:string)=>Promise<void>;
 close:(attempt:CheckoutAttempt,id:string|null)=>Promise<void>;
 /** Relecture fournisseur, synchronisation d'une session terminée et vérification des autres abonnements. */
 completedStillBlocks:(attempt:CheckoutAttempt,subscriptionId:string)=>Promise<boolean>;
 createSession:(attempt:CheckoutAttempt,idempotencyKey:string)=>Promise<SessionView>;
}
function verifySession(a:CheckoutAttempt,s:SessionView):void{
 if(s.attemptId!==a.attempt_id||s.customerId!==a.customer_id||s.livemode!==(a.mode==="live"))throw new Error("BILLING_SESSION_MISMATCH");
}
/** Machine d'état testable avec ports simulés; la réservation réelle est atomique en SQL. */
export async function runReservedCheckout(input:CheckoutInput,p:CheckoutPorts):Promise<CheckoutOutcome>{
 if(p.mode()!==input.mode)return {kind:"disabled"};
 if(await p.existingSubscription(input.customerId))return {kind:"portal"};
 await p.assertPrice(input.priceId,input.interval,input.mode);
 for(let i=0;i<2;i++){
  const a=await p.reserve(input);
  if(a.customer_id!==input.customerId||a.mode!==input.mode)return {kind:"pending"};
  let session=await p.findSession(a);
  if(session){
   verifySession(a,session);
   if(!a.session_id){await p.markOpen(a,session.id);a.session_id=session.id;}
   if(session.status==="complete"){
    if(!session.subscriptionId)return {kind:"pending"};
    if(await p.completedStillBlocks(a,session.subscriptionId))return {kind:"portal"};
    await p.close(a,session.id);continue;
   }
   if(session.status==="expired"){await p.close(a,session.id);continue;}
   if(session.status==="open"&&session.url&&a.price_id===input.priceId&&a.billing_interval===input.interval&&a.terms_version===p.termsVersion)return {kind:"url",url:session.url};
   return {kind:"pending"};
  }
  if(a.session_id)return {kind:"pending"};
  const expires=Date.parse(a.expires_at);
  if(!Number.isFinite(expires))throw new Error("BILLING_RESERVATION_TIME_INVALID");
  if(expires+120000<p.now()){
    if(await p.existingSubscription(a.customer_id))return {kind:"portal"};
    await p.close(a,null);continue;
  }
  if(expires-p.now()<31*60000||a.price_id!==input.priceId||a.billing_interval!==input.interval||a.terms_version!==p.termsVersion)return {kind:"pending"};
  if(await p.existingSubscription(a.customer_id))return {kind:"portal"};
  session=await p.createSession(a,checkoutReservationKey(a.attempt_id));
  verifySession(a,session);
  await p.markOpen(a,session.id);
  if(session.status==="open"&&session.url)return {kind:"url",url:session.url};
  return {kind:"pending"};
 }
 return {kind:"pending"};
}
