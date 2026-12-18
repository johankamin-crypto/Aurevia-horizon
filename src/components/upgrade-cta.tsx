import Link from "next/link";
import { upgradePath, type PaidFeature } from "@/lib/auth/entitlements";
import { getI18n } from "@/lib/i18n/server";

/**
 * Appel sobre à l'offre payante (fr, en, es). Purement un lien vers /upgrade (aucune
 * logique de droit côté client) : la décision d'accès reste sur le serveur et en base.
 * N'est jamais un mur : la formation reste accessible à côté.
 */
export async function UpgradeCta({ variant = "inline", next }: { variant?: "inline" | "card"; next?: string }) {
  const { t } = await getI18n();
  const U = t.common.upgrade;
  if (variant === "inline") {
    return (
      <p className="text-sm text-ink-soft">
        {U.inlineBefore}{" "}
        <Link href={upgradePath(undefined, next)} className="font-semibold text-gold underline">
          {U.inlineLink}
        </Link>{" "}
        {U.inlineAfter}
      </p>
    );
  }
  return (
    <div className="card flex flex-wrap items-center justify-between gap-3">
      <p className="text-sm text-ink-soft">{U.card}</p>
      <Link href={upgradePath(undefined, next)} className="btn-secondary">
        {U.cta}
      </Link>
    </div>
  );
}

/** Encart affiché à la place d'une fonction payante (ex. dossier complet d'une fiche). */
export async function LockedFeature({ feature, next }: { feature: PaidFeature; next: string }) {
  const { t } = await getI18n();
  const label = t.account.features[feature];
  return (
    <section className="card space-y-2" aria-label={label}>
      <h2 className="font-semibold">{label}</h2>
      <p className="text-sm text-ink-soft">{t.common.upgrade.lockedBody}</p>
      <Link href={upgradePath(feature, next)} className="btn-secondary inline-block">
        {t.common.upgrade.cta}
      </Link>
    </section>
  );
}
