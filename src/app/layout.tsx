import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import { DisclaimerBanner, DisclaimerFooter } from "@/components/disclaimer";
import { I18nProvider } from "@/components/i18n-provider";
import { LocaleSwitcher } from "@/components/locale-switcher";
import { getCurrentProfile } from "@/lib/auth/session";
import { getI18n } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return {
    title: { default: "Aurévia Horizon", template: "%s · Aurévia Horizon" },
    description: t.common.meta.description,
    robots: { index: false, follow: false },
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [profile, { locale, t }] = await Promise.all([getCurrentProfile().catch(() => null), getI18n()]);

  return (
    <html lang={locale}>
      <body className="min-h-screen font-sans antialiased">
        <I18nProvider locale={locale} messages={t}>
          <DisclaimerBanner />
          <header className="border-b border-slate-200 bg-white">
            <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3">
              <Link href="/" className="text-lg font-semibold tracking-tight text-ink">
                Aurévia <span className="text-gold">Horizon</span>
              </Link>
              <nav className="flex flex-wrap items-center justify-end gap-x-4 gap-y-2 text-sm" aria-label={t.common.nav.main}>
                {profile ? (
                  <>
                    <Link href="/assets" className="hover:text-gold">
                      {t.common.nav.catalog}
                    </Link>
                    <Link href="/journal" className="hover:text-gold">
                      {t.common.nav.journal}
                    </Link>
                    <Link href="/overlap" className="hover:text-gold">
                      {t.common.nav.overlap}
                    </Link>
                    <Link href="/learn" className="hover:text-gold">
                      {t.common.nav.learn}
                    </Link>
                    <Link href="/account" className="hover:text-gold">
                      {t.common.nav.account}
                    </Link>
                    {profile.role === "admin" && (
                      <Link href="/admin" className="rounded bg-ink px-2 py-1 text-xs font-semibold text-white">
                        {t.common.nav.admin}
                      </Link>
                    )}
                    <form action="/auth/signout" method="post">
                      <button type="submit" className="text-slate-500 hover:text-ink">
                        {t.common.nav.signOut}
                      </button>
                    </form>
                  </>
                ) : (
                  <>
                    <Link href="/glossaire" className="hover:text-gold">
                      {t.common.nav.glossary}
                    </Link>
                    <Link href="/login" className="btn">
                      {t.common.nav.signIn}
                    </Link>
                  </>
                )}
                <LocaleSwitcher />
              </nav>
            </div>
          </header>
          <main className="mx-auto max-w-5xl px-4 py-8">{children}</main>
          <DisclaimerFooter />
        </I18nProvider>
      </body>
    </html>
  );
}
