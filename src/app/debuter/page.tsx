import type { Metadata } from "next";
import Link from "next/link";
import { beginnerGuide, beginnerSources } from "@/lib/learn/beginner";
import { getI18n } from "@/lib/i18n/server";
import { localizedCourses, localizedGlossary } from "@/lib/learn/catalog";
import { getCurrentUserId } from "@/lib/auth/session";
import { pageSocial } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const { locale } = await getI18n();
  const G = beginnerGuide(locale);
  return { title: G.title, description: G.intro, ...pageSocial(G.title, G.intro, "/debuter", locale) };
}

/** Contenu pédagogique en lecture seule : pas d'appel marché, de paywall ou d'écriture. */
export default async function BeginnerPage() {
  const { locale } = await getI18n();
  const G = beginnerGuide(locale);
  const userId = await getCurrentUserId().catch(() => null);
  const learnHref = (slug?: string) => {
    const path = slug ? `/learn/${slug}` : "/learn";
    return userId ? path : `/login?next=${encodeURIComponent(path)}&signup=1`;
  };
  const terms = new Map(localizedGlossary(locale).map((g) => [g.id, g]));
  const courses = new Map(localizedCourses(locale).map((c) => [c.slug, c]));
  return (
    <article className="mx-auto max-w-3xl space-y-8">
      <header className="space-y-3">
        <h1 className="text-3xl sm:text-4xl">{G.title}</h1>
        <p className="max-w-2xl text-sm leading-relaxed text-ink-soft">{G.intro}</p>
        <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-ink">{G.notice}</p>
      </header>
      <ol className="space-y-4">
        {G.steps.map((s, i) => (
          <li key={s.id} className="card space-y-3">
            <h2 className="text-xl">{i + 1}. {s.title}</h2>
            <p className="text-sm leading-relaxed">{s.text}</p>
            <div className="space-y-2">
              <p className="text-xs font-semibold">{G.termsLabel}</p>
              <ul className="flex flex-wrap gap-2 text-sm">
                {s.terms.map((id) => <li key={id}><Link href={`/glossaire#${id}`} className="underline underline-offset-2">{terms.get(id)?.term ?? id}</Link></li>)}
              </ul>
            </div>
            {s.lessons.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-semibold">{G.courseLabel}</p>
                <ul className="space-y-1 text-sm">
                  {s.lessons.map((slug) => <li key={slug}><Link href={learnHref(slug)} className="underline underline-offset-2">{courses.get(slug)?.title ?? slug}</Link></li>)}
                </ul>
              </div>
            )}
          </li>
        ))}
      </ol>
      <section className="card space-y-2 border-gold">
        <h2 className="text-xl">{G.distinctionTitle}</h2>
        <p className="text-sm leading-relaxed">{G.distinction}</p>
      </section>
      <section className="card space-y-2">
        <h2 className="text-xl">{G.exampleTitle}</h2>
        <p className="text-sm leading-relaxed">{G.example}</p>
      </section>
      <section className="card space-y-2 border-amber-200">
        <h2 className="text-xl">{G.marketTitle}</h2>
        <p className="text-sm leading-relaxed">{G.market}</p>
      </section>
      <section className="space-y-2">
        <h2 className="font-semibold">{G.sourcesTitle}</h2>
        <ul className="flex flex-wrap gap-3 text-sm">
          {beginnerSources.map((s) => <li key={s.url}><a href={s.url} target="_blank" rel="noopener noreferrer" className="underline">{s.label}</a></li>)}
        </ul>
      </section>
      <div className="flex flex-wrap gap-3">
        <Link href={learnHref()} className="btn">{G.cta}</Link>
        <Link href="/glossaire" className="btn-secondary">{G.fullGlossary}</Link>
      </div>
    </article>
  );
}
