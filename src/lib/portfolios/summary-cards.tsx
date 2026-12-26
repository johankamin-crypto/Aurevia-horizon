import Link from "next/link";
import { formatPortfolioMoney, simpleReturnPct, type PortfolioSummary } from "./ledger";
import { portfolioLabels } from "./labels";
import { fmt, type Locale, INTL_TAG } from "@/lib/i18n/config";
import { formatPct } from "@/lib/domain/money";

/** Per-account summaries only; no aggregate value across currencies. */
export function PortfolioCard({account:p,locale,link=true}:{account:PortfolioSummary;locale:Locale;link?:boolean}) {
  const t=portfolioLabels(locale);
  const money=(v:string|null)=>formatPortfolioMoney(v,p.currency,INTL_TAG[locale]);
  const ratio=simpleReturnPct(p.gain,p.contributions);
  return <article className="card space-y-3">
    <div className="flex items-start justify-between gap-2">
      <div><h3 className="font-semibold break-words">{p.name}</h3>
        <p className="text-sm text-slate-500">{t.wrappers[p.wrapper]} · {p.currency}</p></div>
      {link&&<Link className="btn-secondary" href={`/portefeuilles/${p.id}`}>{t.open}</Link>}
    </div>
    <dl className="grid gap-3 sm:grid-cols-2 text-sm">
      <div><dt className="text-xs text-slate-500">{p.total_value===null?t.partialValue:t.portfolioValue}</dt><dd className="font-bold text-lg break-words tabular-nums">{money(p.total_value??p.known_total)}</dd></div>
      <div><dt className="text-xs text-slate-500">{t.cash}</dt><dd className="font-semibold tabular-nums">{money(p.cash)}</dd></div>
      <div><dt className="text-xs text-slate-500">{t.deposits}</dt><dd>{money(p.contributions)}</dd></div>
      <div><dt className="text-xs text-slate-500">{t.withdrawals}</dt><dd>{money(p.withdrawals)}</dd></div>
      <div><dt className="text-xs text-slate-500">{t.totalGain}</dt><dd>{money(p.gain)}</dd></div>
      <div><dt className="text-xs text-slate-500">{t.returnPct}</dt><dd>{formatPct(ratio,locale)}</dd></div>
    </dl>
    <p className="text-xs text-slate-500">{t.ratioNote} {t.onlyManual}</p>
    {p.oldest_quote&&<p className="text-xs text-slate-500">{t.oldest} : {p.oldest_quote}</p>}
    {p.missing_quotes>0&&<p role="status" className="text-sm text-amber-800">{fmt(t.missing,{n:p.missing_quotes})}</p>}
    {p.stale_quotes>0&&<p role="status" className="text-sm text-amber-800">{fmt(t.stale,{n:p.stale_quotes})}</p>}
  </article>;
}
