import Link from "next/link";
import { WITHDRAWAL_LABEL, WITHDRAWAL_PATH } from "@/lib/withdrawal/model";
import { fmt, INTL_TAG } from "@/lib/i18n/config";
import { getI18n } from "@/lib/i18n/server";
import { getLegalDoc, LEGAL_ROUTES, type LegalDocId } from "@/lib/legal/documents";
import { LEGAL_UPDATED_AT, MEDIATOR } from "@/lib/legal/identity";
import { metaDescription, pageSocial } from "@/lib/seo";

/** Page légale (mentions, CGV, confidentialité) : contenu statique, fr / en / es, sans requête base. */
export async function LegalPage({ id }: { id: LegalDocId }) {
  const { t, locale } = await getI18n();
  const doc = getLegalDoc(locale, id);
  const updated = new Intl.DateTimeFormat(INTL_TAG[locale], { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${LEGAL_UPDATED_AT}T00:00:00Z`));

  return (
    <article className="mx-auto max-w-3xl space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-semibold">{doc.title}</h1>
        <p className="text-xs text-slate-500">{fmt(t.common.legal.updated, { date: updated })}</p>
        <p className="text-sm text-ink-soft">{doc.intro}</p>
        {MEDIATOR === null && <p className="text-xs text-slate-500">{t.common.legal.toComplete}</p>}
      </header>
      {id === "cgv" && <Link href={WITHDRAWAL_PATH} className="btn-secondary inline-block">{WITHDRAWAL_LABEL[locale]}</Link>}
      {doc.sections.map((s) => (
        <section key={s.title} className="card space-y-2">
          <h2 className="font-semibold">{s.title}</h2>
          {s.paragraphs.map((p) => (
            <p key={p} className="text-sm text-ink-soft">
              {p}
            </p>
          ))}
        </section>
      ))}
    </article>
  );
}

export async function legalMetadata(id: LegalDocId) {
  const { locale } = await getI18n();
  const doc = getLegalDoc(locale, id);
  const description = metaDescription(doc.intro);
  return {
    title: doc.title,
    description,
    ...pageSocial(doc.title, description, LEGAL_ROUTES[id], locale),
  };
}
