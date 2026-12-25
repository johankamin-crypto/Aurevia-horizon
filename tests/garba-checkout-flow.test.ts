import {test} from "node:test";
import assert from "node:assert/strict";
import {runReservedCheckout,type CheckoutInput,type CheckoutPorts,type CheckoutAttempt,type SessionView} from "../src/lib/billing/checkout-orchestrator.ts";

const req:CheckoutInput={userId:"fiction-user",customerId:"cus_fixture",priceId:"price_month",interval:"monthly",locale:"fr",mode:"test"};
function harness(){
 let now=Date.parse("2026-12-25T00:00:00Z"),seq=0,current:CheckoutAttempt|null=null,existing=false,mode:"test"|"live"|null="test",failAfterCreate=false;
 const sessions=new Map<string,SessionView>();const keys:string[]=[];
 const ports:CheckoutPorts={
  now:()=>now,mode:()=>mode,termsVersion:"fixture_terms",
  existingSubscription:async()=>existing,assertPrice:async()=>{},
  reserve:async i=>{
   if(!current||current.state==="closed")current={user_id:i.userId,customer_id:i.customerId,attempt_id:"intent-"+(++seq),price_id:i.priceId,billing_interval:i.interval,
   checkout_locale:i.locale,app_url:"https://example.test",mode:i.mode,terms_version:"fixture_terms",created_at:new Date(now).toISOString(),expires_at:new Date(now+7200000).toISOString(),state:"creating",session_id:null};
   return {...current};
  },
  findSession:async a=>sessions.get("ah-checkout-v2-"+a.attempt_id)??null,
  markOpen:async(a,id)=>{assert.equal(current?.attempt_id,a.attempt_id);if(current!.session_id)assert.equal(current!.session_id,id);current!.session_id=id;current!.state="open";},
  close:async(a,id)=>{assert.equal(current?.attempt_id,a.attempt_id);assert.equal(current!.session_id,id);current!.state="closed";},
  completedStillBlocks:async()=>existing,
  createSession:async(a,key)=>{
   keys.push(key);
   if(!sessions.has(key))sessions.set(key,{id:"session-"+seq,customerId:a.customer_id,attemptId:a.attempt_id,livemode:false,status:"open",url:"https://example.test/checkout/"+seq,subscriptionId:null});
   if(failAfterCreate){failAfterCreate=false;throw new Error("network response lost");}
   return sessions.get(key)!;
  },
 };
 return {ports,sessions,keys,current:()=>current,setExisting:(v:boolean)=>existing=v,setMode:(v:"test"|"live"|null)=>mode=v,advance:(ms:number)=>now+=ms,fail:()=>failAfterCreate=true};
}
test("flux checkout simulé : 12 appels concurrents, une session fournisseur idempotente et un tarif fixé",async()=>{
 const h=harness();
 const outcomes=await Promise.all(Array.from({length:12},()=>runReservedCheckout(req,h.ports)));
 assert.ok(outcomes.every(o=>o.kind==="url"));
 assert.equal(h.sessions.size,1);assert.equal(new Set(h.keys).size,1);assert.equal(h.current()?.price_id,req.priceId);
 h.advance(121000);const r=await runReservedCheckout(req,h.ports);assert.equal(r.kind,"url");assert.equal(h.sessions.size,1);
});
test("flux checkout simulé : changer tarif avec une session ouverte ne crée pas de deuxième paiement",async()=>{
 const h=harness();await runReservedCheckout(req,h.ports);
 const alternative={...req,priceId:"price_year",interval:"yearly"} as const;
 assert.equal((await runReservedCheckout(alternative,h.ports)).kind,"pending");assert.equal(h.sessions.size,1);
 [...h.sessions.values()][0]!.status="expired";
 assert.equal((await runReservedCheckout(alternative,h.ports)).kind,"url");assert.equal(h.sessions.size,2);assert.equal(h.current()?.price_id,"price_year");
});
test("flux checkout simulé : réponse perdue après création, récupération de la session existante",async()=>{
 const h=harness();h.fail();
 await assert.rejects(runReservedCheckout(req,h.ports),/network response lost/);
 assert.equal(h.sessions.size,1);assert.equal(h.current()?.state,"creating");
 assert.equal((await runReservedCheckout(req,h.ports)).kind,"url");assert.equal(h.sessions.size,1);assert.equal(h.current()?.state,"open");
});
test("flux checkout simulé : abonnement existant ou mode incompatible ferment la création",async()=>{
 const h=harness();h.setExisting(true);assert.equal((await runReservedCheckout(req,h.ports)).kind,"portal");assert.equal(h.sessions.size,0);
 h.setExisting(false);h.setMode(null);assert.equal((await runReservedCheckout(req,h.ports)).kind,"disabled");assert.equal(h.sessions.size,0);
});
test("flux checkout simulé : une session d'identité étrangère est rejetée",async()=>{
 const h=harness();await runReservedCheckout(req,h.ports);
 [...h.sessions.values()][0]!.customerId="cus_other";
 await assert.rejects(runReservedCheckout(req,h.ports),/BILLING_SESSION_MISMATCH/);assert.equal(h.sessions.size,1);
});
