import Link from "next/link";
import { BrandLogo } from "@/components/brand";
import { getI18n } from "@/lib/i18n/server";
import { LEGAL_ROUTES } from "@/lib/legal/documents";

/** Rappel permanent : outil informatif, aucun conseil en investissement personnalisé (fr, en, es). */
export async function DisclaimerBanner() {
  const { t } = await getI18n();
  return (
    <div role="note" className="border-b border-white/10 bg-[#071122] px-4 py-2 text-center text-[11.5px] leading-snug text-white/60">
      <strong className="font-semibold text-aurore">{t.common.disclaimer.bannerStrong}</strong> {t.common.disclaimer.banner}
    </div>
  );
}

export async function DisclaimerFooter() {
  const { t } = await getI18n();
  return (
    <footer className="mt-20 bg-nuit text-white/60">
      <div className="horizon-line" />
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 text-xs leading-relaxed sm:px-6 md:grid-cols-[auto_1fr]">
        <div className="space-y-3">
          <BrandLogo />
          <nav aria-label={t.common.legal.nav} className="flex flex-wrap gap-x-4 gap-y-1 text-[13px]">
            <Link href={LEGAL_ROUTES.mentions} className="hover:text-white">
              {t.common.legal.mentions}
            </Link>
            <Link href={LEGAL_ROUTES.cgv} className="hover:text-white">
              {t.common.legal.cgv}
            </Link>
            <Link href={LEGAL_ROUTES.privacy} className="hover:text-white">
              {t.common.legal.privacy}
            </Link>
          </nav>
        </div>
        <div className="max-w-2xl space-y-2 md:justify-self-end">
          <p>{t.common.disclaimer.footer1}</p>
          <p>{t.common.disclaimer.footer2}</p>
        </div>
      </div>
    </footer>
  );
}
