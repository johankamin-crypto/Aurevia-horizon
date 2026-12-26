import {readFileSync,writeFileSync} from "node:fs";
import {issuersFromReference,researchBatch} from "../../src/lib/market/research.ts";
import {fetchSecSubmissions} from "../../src/lib/market/sec-client.ts";
const contact=process.env.MARKET_RESEARCH_CONTACT;
if(!contact)throw new Error("Provide the project's SEC fair-access contact");
const reference=JSON.parse(readFileSync(new URL("../../data/reference/actions-us.json",import.meta.url),"utf8"));
const issuers=issuersFromReference(reference);
const snapshot=await researchBatch({issuers,getSubmissions:async i=>{await new Promise(r=>setTimeout(r,250));return fetchSecSubmissions(i,contact)}});
console.log(JSON.stringify({referenceIssuers:issuers.length,scanned:snapshot.succeeded+snapshot.failed,succeeded:snapshot.succeeded,failed:snapshot.failed,filings:snapshot.filings.length,scannedAt:snapshot.scannedAt},null,2));
if(!snapshot.succeeded)process.exitCode=2;
else if(process.argv.includes("--write-initial")){
  // Explicit local write of public filing metadata only; no quotes, no user data, no API key.
  writeFileSync(new URL("../../data/market/sec-initial.json",import.meta.url),JSON.stringify(snapshot,null,2)+"\n");
}
