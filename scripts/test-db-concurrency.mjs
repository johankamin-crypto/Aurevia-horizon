/** Test GARBA sur un vrai PostgreSQL local jetable. Ne lit aucune URL de
 * connexion, jamais de projet distant. PGBIN désigne uniquement les binaires
 * PostgreSQL 16+ installés localement. */
import assert from "node:assert/strict";
import { readFileSync, readdirSync, mkdtempSync, rmSync, realpathSync, existsSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "node:net";
import pg from "pg";
const root=resolve(dirname(fileURLToPath(import.meta.url)),"../supabase");
const base=mkdtempSync(join(tmpdir(),"aurevia-garba-local-"));
const data=join(base,"db");
function findBin(){
 if(process.env.PGBIN)return resolve(process.env.PGBIN);
 const p=spawnSync("which",["initdb"],{encoding:"utf8"});
 if(p.status===0)return dirname(p.stdout.trim());
 if(existsSync("/usr/lib/postgresql")){
  for(const v of readdirSync("/usr/lib/postgresql").sort((a,b)=>Number(b)-Number(a))){
   const b=join("/usr/lib/postgresql",v,"bin");if(existsSync(join(b,"initdb")))return b;
  }
 }
 throw new Error("PostgreSQL local requis. Définir PGBIN vers les binaires locaux.");
}
const bin=findBin();
function command(name,args){
 const r=spawnSync(join(bin,name),args,{encoding:"utf8",timeout:30000});
 if(r.status!==0)throw new Error(name+": "+(r.stderr||r.stdout||r.error?.message));
}
const localServer=createServer();await new Promise((ok,ko)=>{localServer.once("error",ko);localServer.listen(0,"127.0.0.1",ok);});
const port=localServer.address().port;await new Promise(ok=>localServer.close(ok));
const makeClient=()=>new pg.Client({host:"127.0.0.1",port,user:"postgres",database:"postgres",connectionTimeoutMillis:5000,statement_timeout:20000});
const U=n=>`55555555-5555-4555-8555-${String(n).padStart(12,"0")}`;
let started=false,client;const clients=[];
try{
 command("initdb",["-D",data,"-U","postgres","-A","trust","-E","UTF8","--locale=C.UTF-8"]);
 command("pg_ctl",["-D",data,"-o",`-h 127.0.0.1 -p ${port} -k ''`,"-l",join(base,"postgres.log"),"start","-w","-t","10"]);
 started=true;client=makeClient();await client.connect();
 const dir=(await client.query("show data_directory")).rows[0].data_directory;
 assert.equal(realpathSync(dir),realpathSync(data),"REFUS : serveur différent du cluster local jetable");
 console.log("PG VERSION",(await client.query("select version()")).rows[0].version);
 const execFile=async path=>{
   const sql=readFileSync(path,"utf8").replace(/^\\(?:set ON_ERROR_STOP on|echo .*?)\r?$/gm,"");
   if(/^\\/m.test(sql))throw Error("instruction psql non autorisée : "+path);
   await client.query(sql);console.log("PASS",path.split("/").at(-1));
 };
 await execFile(join(root,"tests/00_supabase_stub.sql"));
 for(const f of readdirSync(join(root,"migrations")).filter(f=>f.endsWith(".sql")).sort())await execFile(join(root,"migrations",f));
 await execFile(join(root,"seed.sql"));
 for(const f of readdirSync(join(root,"tests")).filter(f=>/^[1-9].*\.sql$/.test(f)).sort())await execFile(join(root,"tests",f));
 const sc=(await client.query("select count(*)::int tables,count(*) filter(where relrowsecurity)::int rls from pg_class c join pg_namespace n on c.relnamespace=n.oid where n.nspname='public' and c.relkind='r'")).rows[0];
 assert.equal(sc.rls,sc.tables);console.log("RLS",sc);
 for(let i=1;i<=12;i++)await client.query("insert into auth.users(id,email) values($1,$2)",[U(i),`fixture-${i}@example.test`]);
 await client.query("update public.profiles set stripe_customer_id='cus_fixtureconcurrent' where id=$1",[U(1)]);
 for(let i=0;i<12;i++){const c=makeClient();await c.connect();clients.push(c);await c.query("set role service_role");}
 const reservations=await Promise.allSettled(clients.map((c,i)=>c.query("select public.billing_reserve_checkout_v1($1,$2,$3,$4,$5,$6,$7,$8) as r",[U(1),"cus_fixtureconcurrent",i%2?"price_year":"price_month",i%2?"yearly":"monthly","fr","https://example.test","test","2026-12-25"])));
 const good=reservations.filter(x=>x.status==="fulfilled").map(x=>x.value.rows[0].r);
 assert.equal(good.length,12);assert.equal(new Set(good.map(x=>x.attempt_id)).size,1);assert.equal(new Set(good.map(x=>x.price_id)).size,1);console.log("CHECKOUT CONCURRENCY: 12 appels, une seule réservation, un seul prix");
 const q=await Promise.allSettled(clients.map((c,i)=>c.query("select public.agent_reserve_message_v3($1,$2)",[U(1),`synthetic ${i}`])));
 assert.equal(q.filter(x=>x.status==="fulfilled").length,3);assert.equal(q.filter(x=>x.status==="rejected"&&x.reason.message.includes("AUREVIA_AGENT_QUOTA")).length,9);console.log("FREE CONCURRENCY: 3 acceptées, 9 refusées");
 await client.query("insert into public.agent_usage_events(question_id,user_id,state) select -i,$1,'failed' from generate_series(1,997-(select count(*)::int from public.agent_usage_events where created_at>=now()-interval '24 hours')) i",[U(1)]);
 const qg=await Promise.allSettled(clients.slice(1).map((c,i)=>c.query("select public.agent_reserve_message_v3($1,$2)",[U(i+2),"synthetic global"])));
 assert.equal(qg.filter(x=>x.status==="fulfilled").length,3);assert.equal(qg.filter(x=>x.status==="rejected"&&x.reason.message.includes("AUREVIA_AGENT_BUSY")).length,8);
 assert.equal((await client.query("select count(*)::int n from public.agent_usage_events where created_at>=now()-interval '24 hours'")).rows[0].n,1000);console.log("GLOBAL CONCURRENCY: 3 acceptées, 8 refusées, plafond exact 1000");
 console.log("GARBA : SQL et concurrence réelle locale OK");
}finally{
 await Promise.allSettled(clients.map(c=>c.end()));
 if(client)await client.end().catch(()=>{});
 if(started)command("pg_ctl",["-D",data,"stop","-m","immediate","-w","-t","10"]);
 // Seul le répertoire créé par ce script est supprimé.
 rmSync(base,{recursive:true,force:true});
}
