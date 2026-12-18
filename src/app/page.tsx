import Link from "next/link";
import { getI18n } from "@/lib/i18n/server";

export default async function HomePage() {
  const { t } = await getI18n();
  const h = t.common.home;
  return (
    <section className="space-y-8">
      <div className="space-y-3">
        <h1 className="text-3xl font-semibold tracking-tight">{h.title}</h1>
        <p className="max-w-2xl text-ink-soft">{h.intro}</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {[
          [h.card1Title, h.card1],
          [h.card2Title, h.card2],
          [h.card3Title, h.card3],
          [h.card4Title, h.card4],
        ].map(([title, text]) => (
          <div key={title} className="card">
            <h2 className="font-semibold">{title}</h2>
            <p className="mt-1 text-sm text-ink-soft">{text}</p>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-3">
        <Link href="/journal" className="btn">
          {h.ctaJournal}
        </Link>
        <Link href="/learn" className="btn-secondary">
          {h.ctaLearn}
        </Link>
      </div>
    </section>
  );
}
