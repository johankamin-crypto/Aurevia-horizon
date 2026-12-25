"use client";

import { useActionState, useState } from "react";
import { COPY, parseWithdrawal, declarationText, receiptText, type WithdrawalFields } from "@/lib/withdrawal/model";
import type { Locale } from "@/lib/i18n/config";
import { submitWithdrawal, type WithdrawalState } from "./actions";

const empty: WithdrawalFields = { givenName:"", familyName:"", accountEmail:"", receiptEmail:"", plan:"unknown", contractDate:"", contractReference:"" };
const initial: WithdrawalState = {};

export function WithdrawalForm({ requestId, locale }: { requestId:string; locale:Locale }) {
  const c=COPY[locale];
  const [values,setValues]=useState<WithdrawalFields>(empty);
  const [review,setReview]=useState<WithdrawalFields|null>(null);
  const [invalid,setInvalid]=useState(false);
  const [state,action,busy]=useActionState(submitWithdrawal,initial);
  function set<K extends keyof WithdrawalFields>(key:K,value:WithdrawalFields[K]) {
    setValues(v=>({...v,[key]:value})); setInvalid(false);
  }
  if (state.receipt) {
    const text=receiptText(state.receipt,locale);
    return <section className="card space-y-3" aria-live="polite">
      <h2 className="font-semibold">{c.titleReceipt}</h2><p>{state.message}</p>
      <pre className="whitespace-pre-wrap break-words rounded-xl bg-paper p-3 text-xs">{text}</pre>
      <a className="btn inline-block" href={`data:text/plain;charset=utf-8,${encodeURIComponent(text)}`} download={`Aurevia-Horizon-retractation-${state.receipt.id}.txt`}>{c.download}</a>
    </section>;
  }
  if(review) return <section className="card space-y-4">
    <h2 className="font-semibold">{c.prepare}</h2>
    <pre className="whitespace-pre-wrap break-words text-sm">{declarationText(review,locale)}</pre>
    {state.message && <p role="alert" className="text-sm text-red-700">{state.message}</p>}
    <form action={action} className="flex flex-wrap gap-3">
      <input type="hidden" name="requestId" value={requestId}/>
      <input type="hidden" name="confirm" value="yes"/>
      {Object.entries(review).map(([key,value])=><input key={key} type="hidden" name={key} value={value}/>)}
      <button type="button" className="btn-secondary" disabled={busy} onClick={()=>setReview(null)}>{c.modify}</button>
      <button type="submit" className="btn" disabled={busy}>{c.confirm}</button>
    </form>
  </section>;
  return <form className="card space-y-4" onSubmit={(event)=>{
    event.preventDefault();
    const validated=parseWithdrawal({...values,requestId});
    if(!validated) {setInvalid(true); return;}
    const { requestId:_, ...fields }=validated; setReview(fields);
  }}>
    <div className="grid gap-3 sm:grid-cols-2">
      <label className="text-sm font-semibold">{c.given}<input className="field mt-1" required maxLength={100} autoComplete="given-name" value={values.givenName} onChange={e=>set("givenName",e.target.value)}/></label>
      <label className="text-sm font-semibold">{c.family}<input className="field mt-1" required maxLength={100} autoComplete="family-name" value={values.familyName} onChange={e=>set("familyName",e.target.value)}/></label>
    </div>
    <label className="block text-sm font-semibold">{c.account}<input type="email" className="field mt-1" required maxLength={254} autoComplete="email" value={values.accountEmail} onChange={e=>set("accountEmail",e.target.value)}/></label>
    <label className="block text-sm font-semibold">{c.receipt}<input type="email" className="field mt-1" maxLength={254} value={values.receiptEmail} onChange={e=>set("receiptEmail",e.target.value)}/></label>
    <div className="grid gap-3 sm:grid-cols-2">
      <label className="text-sm font-semibold">{c.plan}<select className="field mt-1" value={values.plan} onChange={e=>set("plan",e.target.value as WithdrawalFields["plan"])}><option value="unknown">{c.unknown}</option><option value="monthly">{c.monthly}</option><option value="yearly">{c.yearly}</option></select></label>
      <label className="text-sm font-semibold">{c.date}<input type="date" className="field mt-1" value={values.contractDate} onChange={e=>set("contractDate",e.target.value)}/></label>
    </div>
    <label className="block text-sm font-semibold">{c.reference}<input className="field mt-1" maxLength={100} value={values.contractReference} onChange={e=>set("contractReference",e.target.value)}/></label>
    <p className="text-xs text-ink-soft">{c.note}</p>
    {invalid&&<p role="alert" className="text-sm text-red-700">{c.invalid}</p>}
    <button className="btn" type="submit">{c.prepare}</button>
  </form>;
}
