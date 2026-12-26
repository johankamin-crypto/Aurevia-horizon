// Integration test against actual Supabase Auth and PostgREST, only on the
// disposable loopback stack. No project linking, remote keys or real accounts.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

assert.ok(!process.env.SUPABASE_ACCESS_TOKEN && !process.env.DATABASE_URL, "Remote environment refused");
const status = JSON.parse(execFileSync("npx", ["--yes","supabase@3.8.0","status","-o","json"], {
  encoding:"utf8",stdio:["ignore","pipe","ignore"],timeout:60000,
}));
const u = new URL(status.API_URL ?? status.SUPABASE_URL ?? "");
assert.equal(u.protocol,"http:");
assert.ok(["127.0.0.1","localhost","[::1]"].includes(u.hostname),"Remote URL refused");
assert.equal(u.port,"54321","Unexpected local API port");
const anon=status.ANON_KEY??status.PUBLISHABLE_KEY;
const service=status.SERVICE_ROLE_KEY??status.SECRET_KEY;
assert.ok(typeof anon==="string"&&anon.length>0&&typeof service==="string"&&service.length>0,"Local keys missing");
const options={auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}};
const admin=createClient(u.origin,service,options);
const ids=[];
const ok=(r,label)=>{assert.ifError(r.error);assert.ok(r.data!==null,label);return r.data;};

try{
 const makeUser=async()=>{
  const uid=randomUUID(),email="garba-"+uid+"@example.test",password="Local-test-"+uid+"!";
  const created=ok(await admin.auth.admin.createUser({email,password,email_confirm:true}),"create synthetic user");
  ids.push(created.user.id);
  const c=createClient(u.origin,anon,options);
  ok(await c.auth.signInWithPassword({email,password}),"sign in synthetic user");
  return {id:created.user.id,c};
 };
 const a=await makeUser(), b=await makeUser();
 // A user only sees their own profile through the actual API gateway.
 const own=ok(await a.c.from("profiles").select("id").in("id",[a.id,b.id]),"RLS profile check");
 assert.deepEqual(own.map(p=>p.id),[a.id]);
 const foreign=await a.c.from("profiles").update({display_name:"Must not update"}).eq("id",b.id).select("id");
 assert.ok(foreign.error||foreign.data.length===0,"Cross-user update succeeded");
 assert.ok((await a.c.from("agent_usage_events").select("question_id")).error,"Private ledger exposed");
 assert.ok((await a.c.rpc("agent_reserve_message_v3",{p_user_id:b.id,p_content:"synthetic"})).error,"Privileged RPC exposed");
 const summary=()=>a.c.rpc("agent_usage_summary_v3");
 assert.equal(ok(await summary(),"initial quota").remaining,3);
 const results=await Promise.all(Array.from({length:12},(_,i)=>admin.rpc("agent_reserve_message_v3",{p_user_id:a.id,p_content:"synthetic "+i})));
 assert.equal(results.filter(r=>!r.error).length,3);
 assert.equal(results.filter(r=>r.error&&r.error.message.includes("AUREVIA_AGENT_QUOTA")).length,9);
 assert.equal(ok(await summary(),"used quota").remaining,0);
 const cleared=await a.c.rpc("agent_clear_history_v3");assert.ifError(cleared.error);
 assert.equal(ok(await summary(),"quota after history clear").remaining,0);
 assert.equal(ok(await b.c.rpc("agent_usage_summary_v3"),"isolated account quota").remaining,3);
 assert.ok((await a.c.from("billing_checkout_intents").select("attempt_id")).error,"Private billing table exposed");
 // New portfolio RPCs: real JWT/RLS, quota serialization and exact decimal transport.
 const portfolioCandidates=[randomUUID(),randomUUID()];
 const creates=await Promise.all(portfolioCandidates.map(id=>a.c.rpc("portfolio_create_v1",{p_id:id,p_name:"Synthetic EUR",p_wrapper:"cto",p_currency:"EUR"})));
 assert.equal(creates.filter(r=>!r.error).length,1,"Free portfolio concurrency quota failed");
 const pid=creates.find(r=>!r.error).data;
 assert.ok(portfolioCandidates.includes(pid));
 const date=new Date().toISOString().slice(0,10);
 const record=(id,kind,amount)=>a.c.rpc("portfolio_record_v1",{
  p_id:id,p_portfolio:pid,p_occurred_on:date,p_kind:kind,p_reference:null,p_quantity:null,p_unit_price:null,p_amount:amount,p_fee:"0",
 });
 ok(await record(randomUUID(),"deposit","100.00000001"),"Portfolio decimal deposit");
 const withdrawals=await Promise.all([record(randomUUID(),"withdrawal","70"),record(randomUUID(),"withdrawal","70")]);
 assert.equal(withdrawals.filter(r=>!r.error).length,1,"Concurrent withdrawals overran cash");
 assert.equal(withdrawals.filter(r=>r.error?.message==="PORTFOLIO_CASH").length,1);
 const portfolioSummary=ok(await a.c.rpc("portfolio_summary_v1"),"Portfolio summary");
 assert.equal(portfolioSummary.length,1);
 assert.equal(portfolioSummary[0].cash,"30.00000001","Exact decimal transport failed");
 const portfolioDetail=ok(await a.c.rpc("portfolio_detail_v1",{p_portfolio:pid}),"Portfolio detail");
 assert.equal(portfolioDetail.transactions.length,2);
 assert.equal(portfolioDetail.transactions[0].amount,"100.00000001");
 assert.deepEqual(ok(await b.c.from("tracked_portfolios").select("id"),"other user portfolio RLS"),[]);
 const foreignPortfolio=await b.c.rpc("portfolio_detail_v1",{p_portfolio:pid});assert.ifError(foreignPortfolio.error);assert.equal(foreignPortfolio.data,null);
 assert.ok((await a.c.from("portfolio_transactions").update({amount:1}).eq("portfolio_id",pid)).error,"Direct operation mutation allowed");
 assert.ok((await b.c.rpc("portfolio_delete_v1",{p_portfolio:pid})).error,"Other user deletion allowed");
 assert.ifError((await a.c.rpc("portfolio_delete_v1",{p_portfolio:pid})).error);
 assert.deepEqual(ok(await a.c.rpc("portfolio_summary_v1"),"Portfolio deletion"),[]);
 console.log("PASS actual Auth sign-in, RLS, PostgREST restrictions, concurrent guide/portfolio quotas and withdrawals, precise portfolio decimals");
}finally{
 // Only synthetic accounts created by this process, on the loopback stack.
 for(const id of ids) await admin.auth.admin.deleteUser(id);
}
