import type { Metadata } from "next";
import Link from "next/link";
import "@fontsource-variable/newsreader";
import "@fontsource-variable/hanken-grotesk";
import "./globals.css";
import { BrandLogo } from "@/components/brand";
import { DisclaimerBanner, DisclaimerFooter } from "@/components/disclaimer";
import { I18nProvider } from "@/components/i18n-provider";
import { LocaleSwitcher } from "@/components/locale-switcher";
import { NavLink } from "@/components/nav-link";
import { getCurrentProfile } from "@/lib/auth/session";
import { getI18n } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return {
    title: { default: "Aurévia Horizon", template: "%s · Aurévia Horizon" },
    description: t.common.meta.description,
    robots: { index: false, follow: false },
    // L'interface existe déjà en fr/en/es : la traduction automatique du navigateur
    // (Chrome/Google Traduction) réécrit le DOM et fait planter React à la mise à jour.
    other: { google: "notranslate" },
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [profile, { locale, t }] = await Promise.all([getCurrentProfile().catch(() => null), getI18n()]);

  return (
    <html lang={locale} translate="no" className="notranslate">
      <body className="flex min-h-screen flex-col overflow-x-clip font-sans antialiased">
        <I18nProvider locale={locale} messages={t}>
          <div className="bg-nuit text-white">
            <DisclaimerBanner />
            <header className="border-b border-white/10">
              <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-8 gap-y-3 px-4 py-4 sm:px-6">
                <Link href="/" className="rounded-md" aria-label="Aurévia Horizon">
                  <BrandLogo />
                </Link>
                {profile && (
                  <nav
                    className="nav-scroll order-last -mx-4 flex w-[calc(100%+2rem)] items-center gap-6 overflow-x-auto px-4 pb-1 md:order-none md:mx-0 md:w-auto md:px-0 md:pb-0"
                    aria-label={t.common.nav.main}
                  >
                    <NavLink href="/learn">{t.common.nav.learn}</NavLink>
                    <NavLink href="/journal">{t.common.nav.journal}</NavLink>
                    <NavLink href="/assets">{t.common.nav.catalog}</NavLink>
                    <NavLink href="/overlap">{t.common.nav.overlap}</NavLink>
                    <NavLink href="/glossaire">{t.common.nav.glossary}</NavLink>
                  </nav>
                )}
                <div className="ml-auto flex items-center gap-3 text-sm sm:gap-4">
                  <LocaleSwitcher />
                  {profile ? (
                    <>
                      {profile.role === "admin" && (
                        <Link href="/admin" className="rounded-md border border-aurore/50 px-2 py-0.5 text-xs font-semibold text-aurore hover:bg-aurore/10">
                          {t.common.nav.admin}
                        </Link>
                      )}
                      <Link href="/account" className="text-white/65 hover:text-white">
                        {t.common.nav.account}
                      </Link>
                      <form action="/auth/signout" method="post">
                        <button type="submit" className="text-white/65 hover:text-white">
                          {t.common.nav.signOut}
                        </button>
                      </form>
                    </>
                  ) : (
                    <>
                      <Link href="/glossaire" className="hidden text-white/65 hover:text-white sm:inline">
                        {t.common.nav.glossary}
                      </Link>
                      <Link href="/login" className="whitespace-nowrap rounded-[10px] bg-white px-3 py-2 text-[13px] font-semibold text-nuit hover:bg-aurore sm:px-3.5 sm:text-sm">
                        {t.common.nav.signIn}
                      </Link>
                    </>
                  )}
                </div>
              </div>
            </header>
          </div>
          <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6">{children}</main>
          <DisclaimerFooter />
        </I18nProvider>
      </body>
    </html>
  );
}
