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
 console.log("PASS actual Auth sign-in, RLS cross-account denial, PostgREST RPC restrictions and concurrent quota");
}finally{
 // Only synthetic accounts created by this process, on the loopback stack.
 for(const id of ids) await admin.auth.admin.deleteUser(id);
}
