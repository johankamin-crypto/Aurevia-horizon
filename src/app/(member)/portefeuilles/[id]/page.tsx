import type { Metadata } from "next";
import Link from "next/link";
import { randomUUID } from "node:crypto";
import { notFound } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import { getI18n } from "@/lib/i18n/server";
import { INTL_TAG } from "@/lib/i18n/config";
import { portfolioLabels,portfolioStatus } from "@/lib/portfolios/labels";
import { listPortfolioSummaries,getPortfolioDetail,searchPortfolioInstruments } from "@/lib/portfolios/queries";
import { portfoliosEnabled } from "@/lib/portfolios/enabled";
import { buildLedger,decimalString,decimal,formatPortfolioMoney,type Instrument } from "@/lib/portfolios/ledger";
import { PortfolioCard } from "@/lib/portfolios/summary-cards";
import { sanitizeReferenceQuery } from "@/lib/reference/identity";
import { setPortfolioQuote,deleteLatestPortfolioTransaction,deletePortfolio,importPortfolioCsv } from "../actions";
import { TransactionForm } from "./transaction-form";

export async function generateMetadata(): Promise<Metadata> {
  const {locale}=await getI18n();return {title:portfolioLabels(locale).title,robots:{index:false,follow:false}};
}
const PAGE_SIZE=25;
export default async function PortfolioPage({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<{status?:string;q?:string;page?:string}>}) {
  const {id}=await params;
  if(!z.uuid().safeParse(id).success) notFound();
  const {profile}=await requireUser(`/portefeuilles/${id}`);
  const {locale}=await getI18n(),t=portfolioLabels(locale),query=await searchParams;
  if(!portfoliosEnabled()) notFound();
  const accounts=await listPortfolioSummaries().catch(()=>null);
  if(!accounts) return <p role="status">{t.unavailable}</p>;
  const account=accounts.find(a=>a.id===id);
  if(!account) notFound();
  const [detail,results]=await Promise.all([
    getPortfolioDetail(id).catch(()=>null),searchPortfolioInstruments(query.q,account,profile.id).catch(()=>null),
  ]);
  if(!detail) return <p role="status">{t.unavailable}</p>;
  const today=new Date().toISOString().slice(0,10);
  let ledger;
  try {ledger=buildLedger(detail.transactions,detail.quotes,today);} catch {return <p role="status">{t.unavailable}</p>;}
  // Distinct reads could observe a concurrent edit. Show detail only if it matches the SQL summary.
  const same=(value:bigint|null,summary:string|null)=>value===null?summary===null:summary!==null&&decimal(summary)===value;
  if(!same(ledger.cash,account.cash)||!same(ledger.knownValue,account.known_total)||
     !same(ledger.deposits,account.contributions)||!same(ledger.withdrawals,account.withdrawals)||
     !same(ledger.totalGain,account.gain)||!same(ledger.totalValue,account.total_value)||
     ledger.holdings.length!==account.open_positions||ledger.holdings.filter(h=>h.value===null).length!==account.missing_quotes)
     return <p role="status">{t.unavailable}</p>;
  const instruments=new Map<string,Instrument>();
  for(const tx of detail.transactions) if(tx.instrument) instruments.set(tx.instrument.id,tx.instrument);
  for(const ref of results??[]) instruments.set(ref.id,ref);
  const money=(v:string|bigint|null)=>formatPortfolioMoney(v,account.currency,INTL_TAG[locale]);
  const unit=(v:string)=>decimalString(decimal(v))+" "+account.currency;
  const banner=portfolioStatus(t,query.status);
  const page=Math.min(Math.max(1,Math.floor(Number(query.page)||1)),Math.max(1,Math.ceil(detail.transactions.length/PAGE_SIZE)));
  const last=detail.transactions.at(-1),rows=[...detail.transactions].reverse().slice((page-1)*PAGE_SIZE,page*PAGE_SIZE);
  const q=sanitizeReferenceQuery(query.q)??"";
  const pageHref=(index:number)=>`/portefeuilles/${id}?page=${index}${q?"&q="+encodeURIComponent(q):""}#transactions`;
  return <div className="space-y-6">
    <header className="space-y-2"><Link className="text-sm underline" href="/portefeuilles">{t.all}</Link><h1 className="break-words">{account.name}</h1><p className="text-sm text-ink-soft">{t.dataNote}</p></header>
    {banner&&<p role="status" className="card">{banner}</p>}
    {!account.editable&&<p role="status" className="card">{t.readOnly}</p>}
    <PortfolioCard account={account} locale={locale} link={false}/>
    <section className="card space-y-3">
      <dl className="grid gap-3 sm:grid-cols-2 text-sm">
        <div><dt>{t.realized}</dt><dd className="font-semibold">{money(ledger.realized)}</dd></div>
        <div><dt>{t.unrealized}</dt><dd className="font-semibold">{money(ledger.unrealized)}</dd></div>
        <div><dt>{t.dividends}</dt><dd className="font-semibold">{money(ledger.dividends)}</dd></div>
        <div><dt>{t.accountFees}</dt><dd className="font-semibold">{money(ledger.accountFees)}</dd></div>
      </dl>
    </section>
    <section className="space-y-3" aria-labelledby="positions">
      <h2 id="positions">{t.positions}</h2>
      {!ledger.holdings.length&&<p>{t.noPositions}</p>}
      <div className="grid gap-4 sm:grid-cols-2">{ledger.holdings.map(h=><article key={h.instrument.id} className="card min-w-0 space-y-3">
        <h3 className="font-semibold break-words">{h.instrument.name}</h3>
        <p className="text-xs text-slate-500">{[h.instrument.ticker,h.instrument.isin].filter(Boolean).join(" · ")}</p>
        <dl className="grid gap-3 grid-cols-2 text-sm">
          <div><dt>{t.quantity}</dt><dd>{decimalString(h.shares)}</dd></div>
          <div><dt>{t.costBasis}</dt><dd>{money(h.basis)}</dd></div>
          <div><dt>{t.value}</dt><dd>{money(h.value)}</dd></div>
          <div><dt>{t.unrealized}</dt><dd>{money(h.unrealized)}</dd></div>
        </dl>
        {h.quote?<p className="text-xs text-ink-soft break-words">{t.quote} : {unit(h.quote.price)} · {h.quote.quoted_on} · {t.source} : {h.quote.source_label}</p>:<p className="text-sm text-amber-800">{t.priceUnknown}</p>}
        {account.editable&&<details><summary className="cursor-pointer underline text-sm">{t.setPrice}</summary>
          <form action={setPortfolioQuote} className="space-y-2 pt-3">
            <input type="hidden" name="portfolio" value={id}/><input type="hidden" name="reference" value={h.instrument.id}/>
            <label className="block text-sm">{t.quote}<input className="field mt-1" name="price" inputMode="decimal" required maxLength={19} defaultValue={h.quote?.price}/></label>
            <label className="block text-sm">{t.quoteDate}<input className="field mt-1" name="date" type="date" required min={h.quote?.quoted_on??"1900-01-01"} max={today} defaultValue={today}/></label>
            <label className="block text-sm">{t.source}<input className="field mt-1" name="source" minLength={2} maxLength={200} required placeholder={t.sourcePlaceholder} defaultValue={h.quote?.source_label}/></label>
            <button type="submit" className="btn-secondary">{t.submit}</button>
          </form>
        </details>}
      </article>)}</div>
    </section>
    {account.editable&&<section className="card space-y-4">
      <h2>{t.addTransaction}</h2><p className="text-sm text-ink-soft">{t.recordNote}</p>
      <form className="space-y-2" method="get" action={`/portefeuilles/${id}#new-operation`}>
        <label className="block text-sm">{t.search}<input name="q" className="field mt-1" maxLength={40} placeholder={t.searchPlaceholder} defaultValue={q}/></label>
        <button className="btn-secondary">{t.searchButton}</button>
        <p className="text-xs text-slate-500">{t.searchNote}</p>
      </form>
      {q&&!results?.length&&<p className="text-sm">{results===null?t.unavailable:t.noResults}</p>}
      <div id="new-operation"><TransactionForm id={randomUUID()} portfolio={id} instruments={[...instruments.values()]} labels={t} today={today} lastDate={last?.occurred_on??""}/></div>
    </section>}
    <section className="card space-y-3" aria-labelledby="transactions">
      <div className="flex items-center justify-between flex-wrap gap-3"><h2 id="transactions">{t.transactions}</h2><a href={`/api/portfolios/export/${id}`} className="btn-secondary" download>{t.exportCsv}</a></div>
      {account.editable&&<details className="text-sm"><summary className="cursor-pointer underline">{t.importCsv}</summary>
        <form action={importPortfolioCsv} className="space-y-2 pt-3">
          <input type="hidden" name="portfolio" value={id}/><p>{t.importNote}</p>
          <label className="block text-sm">{t.importCsv}<input type="file" name="file" accept=".csv,text/csv" className="field mt-1" required/></label>
          <label className="flex items-center gap-2"><input type="checkbox" required name="confirm" value="yes"/>{t.importConfirm}</label>
          <button type="submit" className="btn-secondary">{t.importCsv}</button>
        </form></details>}
      {!rows.length&&<p>{t.noTransactions}</p>}
      {rows.length>0&&<div className="overflow-x-auto"><table className="min-w-full text-sm text-left">
        <thead><tr>{[t.date,t.kind,t.selectInstrument,t.quantity,t.unitPrice,t.amount,t.fee].map(label=><th key={label} scope="col" className="p-2 whitespace-nowrap">{label}</th>)}</tr></thead>
        <tbody>{rows.map(tx=><tr key={tx.id} className="border-t border-line"><td className="p-2 whitespace-nowrap">{tx.occurred_on}</td>
          <td className="p-2">{t.kinds[tx.kind]}</td><td className="p-2 min-w-28">{tx.instrument?.ticker??tx.instrument?.name??"—"}</td>
          <td className="p-2">{tx.quantity??"—"}</td><td className="p-2 whitespace-nowrap">{tx.unit_price===null?"—":unit(tx.unit_price)}</td>
          <td className="p-2 whitespace-nowrap">{tx.amount===null?"—":money(tx.amount)}</td><td className="p-2 whitespace-nowrap">{money(tx.fee)}</td></tr>)}</tbody>
      </table></div>}
      <div className="flex flex-wrap gap-2">{page>1&&<Link className="btn-secondary" href={pageHref(page-1)}>{t.previous}</Link>}
        {page*PAGE_SIZE<detail.transactions.length&&<Link className="btn-secondary" href={pageHref(page+1)}>{t.next}</Link>}</div>
      {account.editable&&last&&<details className="text-sm"><summary className="cursor-pointer underline">{t.undoLast}</summary>
        <form action={deleteLatestPortfolioTransaction} className="space-y-2 pt-2">
          <input type="hidden" name="portfolio" value={id}/><input type="hidden" name="id" value={last.id}/>
          <p>{last.occurred_on} · {t.kinds[last.kind]} {last.instrument?.ticker??last.instrument?.name}</p>
          <label className="flex items-center gap-2"><input type="checkbox" required name="confirm" value="yes"/>{t.undoConfirm}</label>
          <button type="submit" className="btn-secondary">{t.undoLast}</button>
        </form></details>}
    </section>
    <details className="card text-sm"><summary className="cursor-pointer text-red-700">{t.deleteAccount}</summary>
      <form action={deletePortfolio} className="space-y-3 pt-3">
        <input type="hidden" name="portfolio" value={id}/><p>{t.deleteNote}</p>
        <label className="flex items-center gap-2"><input required type="checkbox" name="confirm" value="yes"/>{t.deleteConfirm}</label>
        <button className="btn-secondary text-red-700" type="submit">{t.deleteAccount}</button>
      </form>
    </details>
  </div>;
}