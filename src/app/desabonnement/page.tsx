import type { Metadata } from "next";
import Link from "next/link";
import { getMessages } from "@/lib/i18n/messages";
import { isLocale } from "@/lib/i18n/config";
import { getI18n } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.account.unsubscribe.metaTitle, robots: { index: false } };
}

/**
 * Page publique (sans connexion) ouverte depuis le lien en bas des e-mails d'alerte.
 * Le lien porte la langue de l'e-mail (paramètre l) : la page s'affiche dans la même
 * langue même sur un navigateur sans cookie ni session.
 */
export default async function UnsubscribePage({ searchParams }: { searchParams: Promise<{ u?: string; t?: string; done?: string; l?: string }> }) {
  const { u, t: token, done, l } = await searchParams;
  const resolved = await getI18n();
  const t = isLocale(l) ? getMessages(l) : resolved.t;
  const M = t.account.unsubscribe;

  if (done) {
    return (
      <div className="card mx-auto max-w-md space-y-3 text-center">
        <h1 className="text-xl font-semibold">{M.doneTitle}</h1>
        <p className="text-sm text-ink-soft">{M.done}</p>
        <Link href="/account" className="btn-secondary">
          {M.account}
        </Link>
      </div>
    );
  }

  const valid = Boolean(u && token && /^[0-9a-f-]{36}$/i.test(u) && /^[A-Za-z0-9_-]{32}$/.test(token));
  const lang = isLocale(l) ? `&l=${l}` : "";
  return (
    <div className="card mx-auto max-w-md space-y-3 text-center">
      <h1 className="text-xl font-semibold">{M.title}</h1>
      {valid ? (
        <>
          <p className="text-sm text-ink-soft">{M.confirmText}</p>
          <form method="post" action={`/api/email/unsubscribe?u=${encodeURIComponent(u!)}&t=${encodeURIComponent(token!)}${lang}`}>
            <button type="submit" className="btn">
              {M.confirm}
            </button>
          </form>
        </>
      ) : (
        <p className="text-sm text-ink-soft">
          {M.incompleteBefore}{" "}
          <Link href="/account" className="underline">
            {M.incompleteLink}
          </Link>
          .
        </p>
      )}
    </div>
  );
}
