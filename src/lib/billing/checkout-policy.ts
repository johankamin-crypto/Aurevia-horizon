/** Garde pure, vérifiée côté serveur ET avant création chez Stripe. */
export type BillingMode="test"|"live";
export type Interval="monthly"|"yearly";
export interface BillingGate { enabled:boolean; mode:string|undefined; key:string|undefined; liveLegalReady:boolean }
export function enabledBillingMode(p:BillingGate):BillingMode|null{
 if(!p.enabled||!p.key)return null;
 if(p.mode==="test"&&/^(sk|rk)_test_/.test(p.key))return "test";
 if(p.mode==="live"&&p.liveLegalReady&&/^(sk|rk)_live_/.test(p.key))return "live";
 return null;
}
export interface PriceEvidence {active:boolean;livemode:boolean;currency:string;unit_amount:number|null;recurring?:{interval:string;interval_count:number}|null;tax_behavior?:string|null}
export function validCheckoutPrice(p:PriceEvidence,interval:Interval,mode:BillingMode):boolean{
 return p.active&&p.livemode===(mode==="live")&&p.currency==="eur"&&p.unit_amount===(interval==="yearly"?14289:1299)
  &&p.recurring?.interval===(interval==="yearly"?"year":"month")&&p.recurring?.interval_count===1
  &&(mode==="test"||p.tax_behavior==="inclusive");
}
export function checkoutReservationKey(attemptId:string):string{return "ah-checkout-v2-"+attemptId;}
/** Un abonnement incomplet/en pause/impayé n'autorise pas une vente concurrente. */
export function blocksNewSubscription(status:string):boolean{
 return !["canceled","incomplete_expired"].includes(status);
}
