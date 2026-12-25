import Link from "next/link";
import { BrandLogo } from "@/components/brand";
import { getI18n } from "@/lib/i18n/server";
import { LEGAL_ROUTES } from "@/lib/legal/documents";
import { WITHDRAWAL_LABEL, WITHDRAWAL_PATH } from "@/lib/withdrawal/model";

/** Rappel permanent : outil informatif, aucun conseil en investissement personnalisé (fr, en, es). */
export async function DisclaimerBanner() {
  const { t } = await getI18n();
  return (
    <div role="note" className="mt-16 bg-nuit px-4 py-4 text-center text-xs leading-relaxed text-white/80">
      <strong className="font-semibold text-aurore">{t.common.disclaimer.bannerStrong}</strong> {t.common.disclaimer.banner}
    </div>
  );
}

export async function DisclaimerFooter() {
  const { t, locale } = await getI18n();
  return (
    <footer className="bg-nuit text-white/60">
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
            <Link href={WITHDRAWAL_PATH} className="font-semibold text-white underline underline-offset-2">
              {WITHDRAWAL_LABEL[locale]}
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
