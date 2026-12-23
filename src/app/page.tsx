import Link from "next/link";
import { HorizonSun } from "@/components/brand";
import { getI18n } from "@/lib/i18n/server";

export default async function HomePage() {
  const { t } = await getI18n();
  const h = t.common.home;
  const features = [
    [h.card4Title, h.card4],
    [h.card1Title, h.card1],
    [h.card2Title, h.card2],
    [h.card3Title, h.card3],
  ];
  return (
    <>
      {/* Le ciel de nuit prolonge l'en-tête ; le soleil se lève sur la ligne d'horizon. */}
      <section className="relative -mt-8 ml-[calc(50%-50vw)] sm:-mt-10 w-screen overflow-hidden bg-nuit text-white">
        <div className="relative mx-auto max-w-6xl px-4 pt-14 sm:px-6 sm:pt-20 lg:min-h-[500px] lg:pb-24">
          <div className="relative z-10 max-w-2xl lg:max-w-[34rem]">
            <h1 className="text-[2.6rem] leading-[1.05] tracking-tight sm:text-6xl">{h.title}</h1>
            <p className="mt-6 max-w-xl text-base text-white/75 sm:text-lg">{h.intro}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/learn" className="btn-aurore">
                {h.ctaLearn}
              </Link>
              <Link href="/journal" className="btn-ghost">
                {h.ctaJournal}
              </Link>
            </div>
          </div>
          <HorizonSun className="mx-auto mt-10 block w-full max-w-2xl lg:absolute lg:-right-10 lg:bottom-0 lg:mt-0 lg:w-[62%] lg:max-w-none" />
        </div>
        <div className="horizon-line" />
      </section>

      <section className="grid gap-x-12 gap-y-10 pt-14 sm:grid-cols-2">
        {features.map(([title, text]) => (
          <div key={title} className="border-t border-gold/40 pt-5">
            <h2 className="text-2xl">{title}</h2>
            <p className="mt-2 max-w-md text-ink-soft">{text}</p>
          </div>
        ))}
      </section>
    </>
  );
}
