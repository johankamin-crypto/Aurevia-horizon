import type { Issuer } from "./research.ts";

/** SEC EDGAR public API. No personal portfolio data, cookies, or API tokens are sent. */
export async function fetchSecSubmissions(issuer: Issuer, contact: string, fetcher: typeof fetch = fetch): Promise<unknown> {
  if (!/^\d{10}$/.test(issuer.cik)) throw new Error("Invalid CIK");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact) || /[\r\n]/.test(contact) || contact.length>120) throw new Error("SEC fair-access contact required");
  const result=await fetcher(`https://data.sec.gov/submissions/CIK${issuer.cik}.json`,{
    headers:{"User-Agent":`Aurevia Horizon Market Research ${contact}`,Accept:"application/json"},
    redirect:"error",cache:"no-store",signal:AbortSignal.timeout(6000),
  });
  if(!result.ok) throw new Error(`SEC HTTP ${result.status}`);
  const contentType=result.headers.get("content-type")??"";
  if(!contentType.includes("json")) throw new Error("SEC non-JSON response");
  // Bound memory use even if upstream does not send Content-Length.
  const reader=result.body?.getReader();
  if(!reader) throw new Error("SEC empty response");
  const chunks:Uint8Array[]=[]; let total=0;
  try {
    while(true) {
      const {done,value}=await reader.read();
      if(done) break;
      total+=value.byteLength;
      if(total>12_000_000) throw new Error("SEC response too large");
      chunks.push(value);
    }
  } finally { await reader.cancel().catch(()=>{}); }
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}
