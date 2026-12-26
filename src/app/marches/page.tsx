import type { Metadata } from "next";
import { getI18n } from "@/lib/i18n/server";
import { marketCopy } from "@/lib/market/copy";
import { loadMarketSnapshot, marketResearchEnabled } from "@/lib/market/service";
import { INTL_TAG } from "@/lib/i18n/config";
import { MarketChart } from "./chart";

export async function generateMetadata():Promise<Metadata>{
  const {locale}=await getI18n();return {title:marketCopy[locale].title,description:marketCopy[locale].intro,robots:{index:false,follow:false}};
}
export default async function MarketsPage(){
  const [{locale},snapshot]=await Promise.all([getI18n(),loadMarketSnapshot()]);
  const t=marketCopy[locale];
  const format=(value:string)=>new Intl.DateTimeFormat(INTL_TAG[locale],{dateStyle:"medium",timeZone:"UTC"}).format(new Date(value));
  const formLabel=(form:string)=>form.startsWith("10-K")?t.annual:form.startsWith("10-Q")?t.quarterly:form.startsWith("8-K")?t.event:t.foreign;
  return <div className="space-y-8">
    <header className="space-y-3"><h1 className="text-3xl">{t.title}</h1><p className="text-ink-soft">{t.intro}</p></header>
    <MarketChart locale={locale}/>
    <section className="card space-y-3">
      <h2 className="text-xl">{t.brvm}</h2><p className="text-sm text-ink-soft">{t.brvmText}</p>
      <div className="flex flex-wrap gap-2">
        <a className="btn-secondary" href="https://www.brvm.org/fr/cours-actions/0" target="_blank" rel="noopener noreferrer">{t.brvmQuotes}</a>
        <a className="btn-secondary" href="https://www.brvm.org/fr/bulletins-officiels-de-la-cote" target="_blank" rel="noopener noreferrer">{t.brvmBulletins}</a>
        <a className="btn-secondary" href="https://live.euronext.com/" target="_blank" rel="noopener noreferrer">{t.euronext}</a>
        <a className="btn-secondary" href="https://bdif.amf-france.org/" target="_blank" rel="noopener noreferrer">AMF · BDIF</a>
      </div>
    </section>
    <section className="card space-y-4">
      <h2 className="text-xl">{t.filings}</h2><p className="text-sm text-ink-soft"><strong>{t.agent}.</strong> {t.agentText}</p>
      {!marketResearchEnabled()&&<p role="status" className="rounded-md bg-paper p-3 text-sm">{t.automaticOff}</p>}
      {!snapshot?<p role="status" className="rounded-md bg-paper p-3 text-sm">{t.unavailable}</p>:<>
        <p className="text-sm">{t.snapshot}: <time dateTime={snapshot.scannedAt}>{new Intl.DateTimeFormat(INTL_TAG[locale],{dateStyle:"medium",timeStyle:"short",timeZone:"UTC"}).format(new Date(snapshot.scannedAt))} UTC</time> · {t.success}: {snapshot.succeeded} · {t.failures}: {snapshot.failed}</p>
        {Date.now()-Date.parse(snapshot.scannedAt)>2*86400_000&&<p role="status" className="text-sm text-amber-900">{t.stale}</p>}
        {snapshot.failed>0&&<p role="status" className="text-sm text-amber-900">{t.failed}</p>}
        {snapshot.filings.length===0&&<p className="text-sm">{t.unavailable}</p>}
        <ul className="divide-y divide-line">{snapshot.filings.slice(0,20).map(f=><li key={f.cik+":"+f.accession} className="py-3">
          <p className="font-semibold">{f.ticker} · {f.company}</p>
          <p className="text-sm text-ink-soft">{formLabel(f.form)} ({f.form}) · <time dateTime={f.filed}>{format(f.filed)}</time></p>
          <a href={f.url} target="_blank" rel="noopener noreferrer" className="text-sm font-bold underline">{t.source}</a>
        </li>)}</ul>
      </>}
      <a className="btn-secondary inline-block" href="https://www.sec.gov/search-filings" target="_blank" rel="noopener noreferrer">{t.official} · SEC EDGAR</a>
    </section>
    <p className="text-xs text-ink-soft">{t.noAdvice}</p>
  </div>;
}
