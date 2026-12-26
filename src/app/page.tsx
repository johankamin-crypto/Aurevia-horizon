import type { Metadata } from "next";
import Link from "next/link";
import { HorizonSun } from "@/components/brand";
import { getI18n } from "@/lib/i18n/server";
import { getCurrentUserId } from "@/lib/auth/session";
import { pageSocial } from "@/lib/seo";
import { marketCopy } from "@/lib/market/copy";
import { beginnerGuide } from "@/lib/learn/beginner";

export async function generateMetadata(): Promise<Metadata> {
  const { t, locale } = await getI18n();
  const M = t.common.meta;
  return {
    title: { absolute: M.homeTitle },
    description: M.homeDescription,
    ...pageSocial(M.homeTitle, M.homeDescription, "/", locale),
  };
}

export default async function HomePage() {
  const { t, locale } = await getI18n();
  const market = marketCopy[locale];
  let userId: string | null = null;
  try {
    userId = await getCurrentUserId();
  } catch {
    userId = null; // session illisible : la page reste celle d'un visiteur
  }
  const h = t.common.home;
  // Visiteur : « Commencer » ouvre directement la création de compte gratuite, puis ramène aux cours
  const learnHref = userId ? "/learn" : "/login?next=%2Flearn&signup=1";
  // Visiteur : « Voir l'offre » ouvre aussi la création de compte, puis ramène à la page de l'abonnement
  const upgradeHref = userId ? "/upgrade" : "/login?next=%2Fupgrade&signup=1";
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
              {/* Membre : « Mon tableau de bord » en premier ; visiteur : création de compte puis glossaire */}
              <Link href={userId ? "/dashboard" : learnHref} className="btn-aurore">
                {userId ? t.dashboard.cta : h.ctaLearn}
              </Link>
              <Link href={userId ? "/learn" : "/glossaire"} className="btn-ghost">
                {userId ? h.ctaLearn : h.ctaGlossary}
              </Link>
            </div>
            {!userId&&<Link href="/debuter" className="mt-4 inline-block text-sm font-bold text-white underline underline-offset-4">{beginnerGuide(locale).shortLink}</Link>}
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

      <section className="pt-12">
        <div className="card space-y-4 border-gold/40">
          <h2 className="text-2xl">{market.home}</h2>
          <p className="text-sm text-ink-soft">{market.homeText}</p>
          <Link className="btn-secondary inline-block" href="/marches">{market.cta}</Link>
        </div>
      </section>

      <section className="space-y-6 pt-16" aria-labelledby="pricing-title">
        <h2 id="pricing-title" className="text-3xl">
          {h.pricingTitle}
        </h2>
        <div className="grid gap-6 md:grid-cols-2">
          <div className="card flex flex-col gap-4">
            <div>
              <h3 className="text-xl font-semibold">{h.freeTitle}</h3>
              <p className="mt-1 text-3xl font-extrabold">{h.freePrice}</p>
            </div>
            <ul className="list-disc space-y-1 pl-5 text-sm text-ink-soft">
              {h.freeItems.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <Link href={learnHref} className="btn-secondary mt-auto self-start">
              {h.ctaLearn}
            </Link>
          </div>
          <div className="card flex flex-col gap-4 border-gold">
            <div>
              <h3 className="text-xl font-semibold">{h.paidTitle}</h3>
              <p className="mt-1">
                <span className="text-3xl font-extrabold">{h.paidPrice}</span> <span className="text-sm text-ink-soft">{h.paidPer}</span>
              </p>
              <p className="text-sm font-semibold text-gold">{h.paidYearly}</p>
            </div>
            <ul className="list-disc space-y-1 pl-5 text-sm text-ink-soft">
              {h.paidItems.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <Link href={upgradeHref} className="btn mt-auto self-start">
              {h.paidCta}
            </Link>
          </div>
        </div>
        <p className="text-xs text-slate-500">{h.pricingNote}</p>
      </section>
    </>
  );
}
