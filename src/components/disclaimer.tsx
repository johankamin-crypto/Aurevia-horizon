import { getI18n } from "@/lib/i18n/server";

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
    </footer>
  );
}
