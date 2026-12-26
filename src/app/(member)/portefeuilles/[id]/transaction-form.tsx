"use client";
import { useState } from "react";
import type { Instrument,Kind } from "@/lib/portfolios/ledger";
import type { PortfolioLabels } from "@/lib/portfolios/labels";
import { recordPortfolioTransaction } from "../actions";

export function TransactionForm({id,portfolio,instruments,labels:t,today,lastDate}:{id:string;portfolio:string;instruments:Instrument[];labels:PortfolioLabels;today:string;lastDate:string}) {
  const [kind,setKind]=useState<Kind>("deposit");
  const trade=kind==="buy"||kind==="sell";
  const instrumentNeeded=trade||kind==="dividend";
  return <form action={recordPortfolioTransaction} className="space-y-3">
    <input type="hidden" name="id" value={id}/><input type="hidden" name="portfolio" value={portfolio}/>
    <div className="grid gap-3 sm:grid-cols-2">
      <label className="block text-sm">{t.kind}<select className="field mt-1" name="kind" value={kind} onChange={e=>setKind(e.target.value as Kind)}>
        {Object.entries(t.kinds).map(([value,label])=><option key={value} value={value}>{label}</option>)}
      </select></label>
      <label className="block text-sm">{t.date}<input name="date" type="date" className="field mt-1" required min={lastDate||"1900-01-01"} max={today} defaultValue={today}/></label>
      {instrumentNeeded&&<label className="block text-sm sm:col-span-2">{t.selectInstrument}<select name="reference" className="field mt-1" required defaultValue="">
        <option value="">{t.selectInstrument}</option>{instruments.map(i=><option key={i.id} value={i.id}>{[i.ticker,i.name,i.isin].filter(Boolean).join(" · ")}</option>)}
      </select></label>}
      {trade?<><label className="block text-sm">{t.quantity}<input className="field mt-1" name="quantity" inputMode="decimal" required maxLength={19}/></label>
        <label className="block text-sm">{t.unitPrice}<input className="field mt-1" name="price" inputMode="decimal" required maxLength={19}/></label></>:
        <label className="block text-sm">{t.amount}<input className="field mt-1" name="amount" inputMode="decimal" required maxLength={19}/></label>}
      {instrumentNeeded&&<label className="block text-sm">{t.fee}<input className="field mt-1" name="fee" inputMode="decimal" defaultValue="0" maxLength={19}/></label>}
    </div>
    <button className="btn" type="submit" disabled={instrumentNeeded&&!instruments.length}>{t.submit}</button>
  </form>;
}
