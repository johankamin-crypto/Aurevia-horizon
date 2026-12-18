import Link from "next/link";
import { getI18n } from "@/lib/i18n/server";

/** Rappel affiché sur chaque cours et chaque quiz (fr, en, es). */
export async function LearningDisclaimer() {
  const { t } = await getI18n();
  return (
    <p role="note" className="rounded-md border border-gold/30 bg-gold-soft px-3 py-2 text-xs text-ink-soft">
      {t.common.learningDisclaimer.text}{" "}
      <Link href="/glossaire" className="font-medium text-ink underline">
        {t.common.learningDisclaimer.glossaryLink}
      </Link>
      .
    </p>
  );
}
