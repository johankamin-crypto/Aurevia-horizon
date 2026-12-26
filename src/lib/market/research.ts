/** GARBA market research agent: deterministic public facts only, no LLM, no price scraping. */
export type Currency = "EUR" | "USD" | "XOF";
export type QuoteCadence = "realtime" | "delayed" | "close" | "manual";
export interface MarketQuote {
  instrumentId: string;
  price: number;
  currency: Currency;
  asOf: string;
  receivedAt: string;
  cadence: QuoteCadence;
  sourceId: string;
  sourceUrl: string;
}
export interface SourceRights {
  id: string;
  canCalculate: boolean;
  canDisplay: boolean;
  authorizedCadences: readonly QuoteCadence[];
  allowedOrigin: string;
}
export interface QuoteTarget {
  instrumentId: string;
  currency: Currency;
}
/**
 * Choose the latest credible quote without silently calling a widget a price API.
 * A newer delayed quote can supersede an obsolete real-time quote. The actual
 * cadence/as-of always travels with the value. No currency conversion.
 */
export function selectMarketQuote(
  target: QuoteTarget, candidates: readonly MarketQuote[], rights: readonly SourceRights[], now = Date.now(),
): MarketQuote | null {
  const valid = candidates.filter(q => {
    const policy = rights.find(r => r.id === q.sourceId);
    if (!policy?.canCalculate || !policy.canDisplay || !policy.authorizedCadences.includes(q.cadence)) return false;
    if (q.instrumentId !== target.instrumentId || q.currency !== target.currency || !Number.isFinite(q.price) || q.price <= 0) return false;
    const time = Date.parse(q.asOf), received = Date.parse(q.receivedAt);
    if (!Number.isFinite(time) || !Number.isFinite(received) || time > received || received > now) return false;
    // More than seven days old is not a usable latest quote. The UI can display
    // a separately labelled historic price, but not silently value with it.
    if (now - time > 7 * 86400_000) return false;
    try {
      const url = new URL(q.sourceUrl);
      return url.protocol === "https:" && !url.username && !url.password && url.origin === policy.allowedOrigin;
    } catch { return false; }
  });
  const rank: Record<QuoteCadence, number> = { realtime: 4, delayed: 3, close: 2, manual: 1 };
  return [...valid].sort((a,b) => Date.parse(b.asOf) - Date.parse(a.asOf) || rank[b.cadence] - rank[a.cadence])[0] ?? null;
}

export const PILOT_SYMBOLS = ["AAPL", "MSFT", "NVDA", "KO", "JPM"] as const;
export type ReferenceIssuer = { ticker: string; name: string; source_url: string; venue_mic: string; data_as_of: string };
export type Issuer = { ticker: string; name: string; cik: string };
export type Filing = {
  ticker: string; company: string; cik: string; accession: string; form: string;
  filed: string; reported: string | null; url: string;
};
export type ResearchSnapshot = {
  version: 1;
  scannedAt: string;
  cursor: number;
  succeeded: number;
  failed: number;
  filings: Filing[];
};
const FORMS = new Set(["10-K","10-K/A","10-Q","10-Q/A","8-K","8-K/A","20-F","20-F/A","6-K","6-K/A","40-F","40-F/A"]);
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const ACCESSION = /^\d{10}-\d{2}-\d{6}$/;
function dateOnly(v: unknown): v is string {
  return typeof v === "string" && DAY.test(v) && Number.isFinite(Date.parse(v)) && new Date(v).toISOString().slice(0,10) === v;
}
function asRecord(v: unknown): Record<string, unknown> {
  return v && typeof v === "object" && !Array.isArray(v) ? v as Record<string, unknown> : {};
}
/** The only identifiers scanned are existing official reference records. */
export function issuersFromReference(records: readonly ReferenceIssuer[]): Issuer[] {
  const unique = new Map<string, Issuer>();
  for (const row of records) {
    if (!/^[A-Z0-9.]{1,12}$/.test(row.ticker) || !row.name || !["XNAS","XNYS"].includes(row.venue_mic)) continue;
    try {
      const u = new URL(row.source_url);
      if (u.origin !== "https://www.sec.gov" || u.pathname !== "/edgar/browse/") continue;
      const cik = (u.searchParams.get("CIK") ?? "").padStart(10,"0");
      if (!/^\d{10}$/.test(cik) || Number(cik) === 0 || unique.has(cik)) continue;
      unique.set(cik,{ticker:row.ticker, name:row.name.slice(0,350), cik});
    } catch { continue; }
  }
  const rank = new Map<string, number>(PILOT_SYMBOLS.map((s,i)=>[s,i]));
  return [...unique.values()].sort((a,b)=>(rank.get(a.ticker) ?? 999) - (rank.get(b.ticker) ?? 999) || a.ticker.localeCompare(b.ticker));
}
export function batchAt(issuers: readonly Issuer[], cursor: number, size = 5): { batch: Issuer[]; next: number } {
  if (!issuers.length) return {batch:[],next:0};
  const start = Number.isSafeInteger(cursor) && cursor >= 0 && cursor < issuers.length ? cursor : 0;
  const max = Math.min(5,Math.max(1,Math.floor(size)));
  return {batch:issuers.slice(start,start+max),next:start+max>=issuers.length?0:start+max};
}
/** Extract filing facts and deep links; no copying of third-party reports or AI-invented numbers. */
export function parseSecFilings(payload: unknown, issuer: Issuer, today: string): Filing[] {
  const body=asRecord(payload);
  const returnedCik=String(body.cik ?? "").padStart(10,"0");
  if (returnedCik!==issuer.cik || !dateOnly(today)) throw new Error("SEC identity mismatch");
  const recent=asRecord(asRecord(body.filings).recent);
  const forms=recent.form, accessions=recent.accessionNumber, dates=recent.filingDate, reportDates=recent.reportDate;
  if (!Array.isArray(forms) || !Array.isArray(accessions) || !Array.isArray(dates) || forms.length!==accessions.length || forms.length!==dates.length) {
    throw new Error("SEC filing schema mismatch");
  }
  const out: Filing[] = [];
  const seen=new Set<string>();
  for(let i=0;i<Math.min(forms.length,200);i++) {
    const form=forms[i], accession=accessions[i], filed=dates[i];
    if (typeof form!=="string" || !FORMS.has(form) || typeof accession!=="string" || !ACCESSION.test(accession) || seen.has(accession) || !dateOnly(filed) || filed>today) continue;
    seen.add(accession);
    const reported = Array.isArray(reportDates) && dateOnly(reportDates[i]) && reportDates[i]<=today ? reportDates[i] : null;
    // The index link is built solely from SEC identifiers, not an untrusted URL.
    const url = `https://www.sec.gov/Archives/edgar/data/${Number(issuer.cik)}/${accession.replaceAll("-","")}/${accession}-index.htm`;
    out.push({ticker:issuer.ticker,company:issuer.name,cik:issuer.cik,accession,form,filed,reported,url});
  }
  return out.sort((a,b)=>b.filed.localeCompare(a.filed)||b.accession.localeCompare(a.accession)).slice(0,4);
}
export function mergeFilings(old: readonly Filing[], fresh: readonly Filing[]): Filing[] {
  const all=new Map<string,Filing>();
  for(const f of [...old,...fresh]) all.set(`${f.cik}:${f.accession}`,f);
  return [...all.values()].sort((a,b)=>b.filed.localeCompare(a.filed)||b.accession.localeCompare(a.accession)).slice(0,80);
}
/** Bounded, sequential and injectable for real source verification and tests. */
export async function researchBatch(input: {
  issuers: readonly Issuer[]; previous?: ResearchSnapshot | null;
  getSubmissions: (issuer: Issuer)=>Promise<unknown>; now?: Date;
}): Promise<ResearchSnapshot> {
  const now=input.now??new Date();
  const {batch,next}=batchAt(input.issuers,input.previous?.cursor??0);
  let succeeded=0, failed=0; const fresh:Filing[]=[];
  for(const issuer of batch) {
    try { fresh.push(...parseSecFilings(await input.getSubmissions(issuer),issuer,now.toISOString().slice(0,10))); succeeded++; }
    catch { failed++; }
  }
  return {version:1,scannedAt:now.toISOString(),cursor:succeeded?next:(input.previous?.cursor??0),succeeded,failed,filings:mergeFilings(input.previous?.filings??[],fresh)};
}
export function isSnapshot(value: unknown): value is ResearchSnapshot {
  const r=asRecord(value);
  return r.version===1 && typeof r.scannedAt==="string" && Number.isFinite(Date.parse(r.scannedAt))
    && Number.isSafeInteger(r.cursor) && Number(r.cursor)>=0
    && Number.isSafeInteger(r.succeeded) && Number(r.succeeded)>=0 && Number(r.succeeded)<=5
    && Number.isSafeInteger(r.failed) && Number(r.failed)>=0 && Number(r.failed)<=5
    && Array.isArray(r.filings) && r.filings.length<=80 && r.filings.every((x:unknown)=>{
      const f=asRecord(x);
      return typeof f.ticker==="string" && /^[A-Z0-9.]{1,12}$/.test(f.ticker) &&
        typeof f.company==="string" && f.company.length<=350 && typeof f.cik==="string" && /^\d{10}$/.test(f.cik) &&
        typeof f.accession==="string" && ACCESSION.test(f.accession) && typeof f.form==="string" && FORMS.has(f.form) &&
        dateOnly(f.filed) && (f.reported===null||dateOnly(f.reported)) &&
        f.url===`https://www.sec.gov/Archives/edgar/data/${Number(f.cik)}/${f.accession.replaceAll("-","")}/${f.accession}-index.htm`;
    });
}
