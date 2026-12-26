import type { Metadata } from "next";
import { beginnerGuide } from "@/lib/learn/beginner";
import Link from "next/link";
import { localizedGlossary } from "@/lib/learn/localize";
import { INTL_TAG } from "@/lib/i18n/config";
import { getCurrentUserId } from "@/lib/auth/session";
import { getI18n } from "@/lib/i18n/server";
import { pageSocial } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const { t, locale } = await getI18n();
  return {
    title: t.learn.glossary.title,
    description: t.learn.glossary.intro,
    ...pageSocial(t.learn.glossary.title, t.learn.glossary.intro, "/glossaire", locale),
  };
}

// Contenu statique compilé avec l'application, mémoïsé par langue : aucune requête base.
// Accessible sans connexion, en fr / en / es (langue : cookie ou navigateur pour un visiteur).
export default async function GlossaryPage() {
  const { t, locale } = await getI18n();
  let userId: string | null = null;
  try {
    userId = await getCurrentUserId();
  } catch {
    userId = null; // session illisible : la page reste celle d'un visiteur
  }
  // Visiteur : le lien vers les cours ouvre la création de compte gratuite
  const learnHref = userId ? "/learn" : "/login?next=%2Flearn&signup=1";
  const G = t.learn.glossary;
  const B = beginnerGuide(locale);
  const sorted = localizedGlossary(locale).sort((a, b) => a.term.localeCompare(b.term, INTL_TAG[locale]));

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold">{G.title}</h1>
        <p className="text-sm text-ink-soft">{G.intro}</p>
      </div>
      <nav className="flex flex-wrap gap-2 text-xs" aria-label={G.quickAccess}>
        {sorted.map((g) => (
          <a key={g.id} href={`#${g.id}`} className="rounded-full bg-white px-2 py-1 ring-1 ring-slate-200 hover:ring-gold">
            {g.term.split(" (")[0]}
          </a>
        ))}
      </nav>
      <dl className="space-y-3">
        {sorted.map((g) => (
          <div key={g.id} id={g.id} className="card scroll-mt-4">
            <dt className="font-semibold">{g.term}</dt>
            <dd className="mt-1 text-sm text-ink-soft">{g.definition}</dd>
          </div>
        ))}
      </dl>
      <div className="flex flex-wrap gap-3">
        <Link href="/debuter" className="btn">{B.shortLink}</Link>
        <Link href={learnHref} className="btn-secondary">{G.courses}</Link>
      </div>
    </div>
  );
}
