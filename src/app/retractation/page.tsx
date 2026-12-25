import { randomUUID } from "node:crypto";
import { getLocale } from "@/lib/i18n/server";
import { PUBLISHER } from "@/lib/legal/identity";
import { COPY } from "@/lib/withdrawal/model";
import { withdrawalEnabled } from "@/lib/withdrawal/server";
import { WithdrawalForm } from "./withdrawal-form";

export const dynamic = "force-dynamic";
export const metadata = { title:"Rétractation / Withdrawal / Desistimiento", robots:{ index:false, follow:true } };

export default async function WithdrawalPage() {
  const locale=await getLocale();
  const c=COPY[locale];
  return <article className="mx-auto max-w-2xl space-y-5">
    <h1 className="text-2xl font-semibold">{c.title}</h1>
    <p className="text-sm text-ink-soft">{c.intro}</p>
    {withdrawalEnabled() ? <WithdrawalForm requestId={randomUUID()} locale={locale}/> : <p role="status" className="card">{c.unavailable}</p>}
    <p className="text-sm">{c.other} <a className="font-semibold underline" href={`mailto:${PUBLISHER.email}`}>{PUBLISHER.email}</a> · {PUBLISHER.address}</p>
    <a className="text-sm font-semibold underline" href="/confidentialite">{({fr:"Politique de confidentialité",en:"Privacy policy",es:"Política de privacidad"})[locale]}</a>
  </article>;
}
