import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "@fontsource-variable/bricolage-grotesque";
import "@fontsource-variable/nunito-sans";
import "./globals.css";
import { BrandLogo } from "@/components/brand";
import { DisclaimerBanner, DisclaimerFooter } from "@/components/disclaimer";
import { I18nProvider } from "@/components/i18n-provider";
import { LocaleSwitcher } from "@/components/locale-switcher";
import { NavLink, TabBar } from "@/components/nav-link";
import { aiFeaturesEnabled } from "@/lib/agent/availability";
import { getCurrentProfile } from "@/lib/auth/session";
import { getI18n } from "@/lib/i18n/server";
import { optionalServerEnv } from "@/lib/env.server";
import { publicEnv } from "@/lib/env.public";
import { isIndexableHost, OG_LOCALE, SITE_NAME, siteUrl } from "@/lib/seo";

/** Mobile : largeur de l'écran, zoom laissé libre (accessibilité), barre du navigateur aux couleurs du site. */
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0b1830", colorScheme: "light" };

export async function generateMetadata(): Promise<Metadata> {
  const { t, locale } = await getI18n();
  const indexable = isIndexableHost(publicEnv.appUrl) && optionalServerEnv("PUBLIC_INDEXING_ENABLED")==="true";
  return {
    metadataBase: siteUrl(publicEnv.appUrl),
    title: { default: SITE_NAME, template: `%s · ${SITE_NAME}` },
    description: t.common.meta.description,
    applicationName: SITE_NAME,
    // Indexation seulement sur le domaine définitif (voir src/lib/seo.ts) ; préproduction toujours fermée
    robots: indexable ? { index: true, follow: true } : { index: false, follow: false },
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      locale: OG_LOCALE[locale],
      title: SITE_NAME,
      description: t.common.meta.description,
    },
    twitter: { card: "summary_large_image", title: SITE_NAME, description: t.common.meta.description },
    formatDetection: { telephone: false },
    // L'interface existe déjà en fr/en/es : la traduction automatique du navigateur
    // (Chrome/Google Traduction) réécrit le DOM et fait planter React à la mise à jour.
    other: { google: "notranslate" },
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [profile, { locale, t }] = await Promise.all([getCurrentProfile().catch(() => null), getI18n()]);

  return (
    <html lang={locale} translate="no" className="notranslate">
      <body className={`flex min-h-screen flex-col overflow-x-clip font-sans antialiased ${profile ? "has-tabbar" : ""}`}>
        <I18nProvider locale={locale} messages={t}>
          <a href="#contenu" className="skip-link">
            {t.common.nav.skip}
          </a>
          <header className="sticky top-0 z-30 border-b-2 border-line bg-white/95 backdrop-blur">
            <div className="mx-auto flex max-w-6xl items-center gap-x-3 px-3 py-3 sm:gap-x-6 sm:px-6">
              <Link href={profile ? "/dashboard" : "/"} className="shrink-0 rounded-md" aria-label="Aurevia Horizon">
                <BrandLogo tone="dark" />
              </Link>
              {profile && (
                <nav className="hidden items-center gap-1 md:flex" aria-label={t.common.nav.main}>
                  <NavLink href="/dashboard">{t.dashboard.nav}</NavLink>
                  <NavLink href="/learn">{t.common.nav.learn}</NavLink>
                  <NavLink href="/formation">{t.intensive.nav}</NavLink>
                  <NavLink href="/journal">{t.common.nav.journal}</NavLink>
                  <NavLink href="/assets">{t.common.nav.catalog}</NavLink>
                  <NavLink href="/overlap">{t.common.nav.overlap}</NavLink>
                  <NavLink href="/glossaire">{t.common.nav.glossary}</NavLink>
                  <NavLink href="/immobilier">{t.realestate.nav}</NavLink>
                  {aiFeaturesEnabled() && <NavLink href="/guide">{t.guide.nav}</NavLink>}
                </nav>
              )}
              <div className="ml-auto flex min-w-0 items-center gap-1 text-sm sm:gap-3">
                <LocaleSwitcher />
                {profile ? (
                  <>
                    {profile.role === "admin" && (
                      <Link href="/admin" className="shrink-0 rounded-full bg-action/10 px-2.5 py-1.5 text-xs font-extrabold text-action-dark hover:bg-action/20">
                        {t.common.nav.admin}
                      </Link>
                    )}
                    <Link href="/account" className="hidden rounded-full px-3 py-2 font-bold text-ink-soft hover:bg-paper hover:text-ink md:inline-flex">
                      {t.common.nav.account}
                    </Link>
                    <form action="/auth/signout" method="post">
                      <button
                        type="submit"
                        aria-label={t.common.nav.signOut}
                        title={t.common.nav.signOut}
                        className="flex h-11 min-w-11 items-center justify-center rounded-full font-bold text-ink-soft hover:bg-paper hover:text-ink sm:px-3"
                      >
                        <svg className="sm:hidden" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3" />
                          <path d="M10 17l-5-5 5-5M5 12h11" />
                        </svg>
                        <span className="hidden sm:inline">{t.common.nav.signOut}</span>
                      </button>
                    </form>
                  </>
                ) : (
                  <>
                    <Link href="/glossaire" className="hidden rounded-full px-3 py-2 font-bold text-ink-soft hover:bg-paper hover:text-ink sm:inline-flex">
                      {t.common.nav.glossary}
                    </Link>
                    <Link href="/login" className="btn-aurore whitespace-nowrap px-4 py-2">
                      {t.common.nav.signIn}
                    </Link>
                  </>
                )}
              </div>
            </div>
          </header>
          <main id="contenu" tabIndex={-1} className="mx-auto w-full min-w-0 max-w-6xl flex-1 px-4 py-8 outline-none sm:px-6 sm:py-10">{children}</main>
          {profile && (
            <TabBar
              label={t.common.nav.main}
              items={[
                { href: "/dashboard", label: t.dashboard.nav, icon: "dashboard" },
                { href: "/learn", label: t.common.nav.learn, icon: "learn" },
                { href: "/assets", label: t.common.nav.catalog, icon: "catalog" },
                { href: "/journal", label: t.common.nav.journal, icon: "journal" },
                { href: "/account", label: t.common.nav.account, icon: "account" },
              ]}
            />
          )}
          {/* Rappel permanent, placé tout en bas de chaque page, juste au-dessus du pied de page */}
          <DisclaimerBanner />
          <DisclaimerFooter />
        </I18nProvider>
      </body>
    </html>
  );
}
