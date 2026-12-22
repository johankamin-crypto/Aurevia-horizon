import Link from "next/link";
import { getI18n } from "@/lib/i18n/server";
import { LEGAL_ROUTES } from "@/lib/legal/documents";

/** Rappel permanent : outil informatif, aucun conseil en investissement personnalisé (fr, en, es). */
export async function DisclaimerBanner() {
  const { t } = await getI18n();
  return (
    <div role="note" className="border-b border-gold/30 bg-gold-soft px-4 py-2 text-center text-xs text-ink-soft">
      <strong className="font-semibold text-ink">{t.common.disclaimer.bannerStrong}</strong> {t.common.disclaimer.banner}
    </div>
  );
}

export async function DisclaimerFooter() {
  const { t } = await getI18n();
  return (
    <footer className="mt-16 border-t border-slate-200 px-4 py-6 text-center text-xs text-slate-500">
      <p>{t.common.disclaimer.footer1}</p>
      <p className="mt-1">{t.common.disclaimer.footer2}</p>
      <nav aria-label={t.common.legal.nav} className="mt-3 flex flex-wrap justify-center gap-x-4 gap-y-1">
        <Link href={LEGAL_ROUTES.mentions} className="underline hover:text-ink">
          {t.common.legal.mentions}
        </Link>
        <Link href={LEGAL_ROUTES.cgv} className="underline hover:text-ink">
          {t.common.legal.cgv}
        </Link>
        <Link href={LEGAL_ROUTES.privacy} className="underline hover:text-ink">
          {t.common.legal.privacy}
        </Link>
      </nav>
    </footer>
  );
}
