import type { Metadata } from "next";
import { randomUUID } from "node:crypto";
import { requireUser,hasTier } from "@/lib/auth/session";
import { getI18n } from "@/lib/i18n/server";
import { portfolioLabels,portfolioStatus } from "@/lib/portfolios/labels";
import { listPortfolioSummaries } from "@/lib/portfolios/queries";
import { portfoliosEnabled } from "@/lib/portfolios/enabled";
import { PortfolioCard } from "@/lib/portfolios/summary-cards";
import { createPortfolio } from "./actions";

export async function generateMetadata(): Promise<Metadata> {
  const {locale}=await getI18n();return {title:portfolioLabels(locale).title,robots:{index:false,follow:false}};
}
export default async function PortfoliosPage({searchParams}:{searchParams:Promise<{status?:string}>}) {
  const {profile}=await requireUser("/portefeuilles");
  const {locale}=await getI18n();
  const t=portfolioLabels(locale),params=await searchParams;
  if(!portfoliosEnabled()) return <section><h1>{t.title}</h1><p>{t.disabled}</p></section>;
  const accounts=await listPortfolioSummaries().catch(()=>null);
  if(!accounts) return <section><h1>{t.title}</h1><p>{t.unavailable}</p></section>;
  const capacity=hasTier(profile,"investor")?20:1;
  const banner=portfolioStatus(t,params.status);
  return <div className="space-y-6">
    <header className="space-y-2"><h1>{t.title}</h1><p className="text-ink-soft">{t.description}</p><p className="text-sm text-ink-soft">{t.currencyNote} {t.dataNote}</p></header>
    {banner&&<p role="status" className="card">{banner}</p>}
    <div className="grid gap-4 sm:grid-cols-2">{accounts.map(p=><PortfolioCard key={p.id} account={p} locale={locale}/>)}</div>
    {!accounts.length&&<p>{t.noPortfolios}</p>}
    <section className="card space-y-4">
      <h2>{t.create}</h2><p className="text-sm text-ink-soft">{t.freeLimit}</p>
      {accounts.length<capacity?<form action={createPortfolio} className="space-y-3">
        <input type="hidden" name="id" value={randomUUID()}/>
        <label className="block text-sm">{t.name}<input className="field mt-1" name="name" required maxLength={80} placeholder={t.nameExample}/></label>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-sm">{t.wrapper}<select className="field mt-1" name="wrapper" defaultValue="cto">{Object.entries(t.wrappers).map(([v,label])=><option key={v} value={v}>{label}</option>)}</select></label>
          <label className="block text-sm">{t.currency}<select className="field mt-1" name="currency">{["EUR","USD","XOF"].map(c=><option key={c}>{c}</option>)}</select></label>
        </div><button className="btn" type="submit">{t.cta}</button>
      </form>:<p>{t.limitReached}</p>}
    </section>
  </div>;
}
