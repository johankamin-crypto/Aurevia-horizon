"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Lien de navigation de l'en-tête (écran large) : la rubrique en cours est une pastille bleue (aria-current). */
export function NavLink({ href, children, exact = false }: { href: string; children: React.ReactNode; exact?: boolean }) {
  const pathname = usePathname() || "/";
  const active = exact ? pathname === href : isActive(pathname, href);
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`whitespace-nowrap rounded-full px-3.5 py-2 text-sm font-bold transition-colors ${
        active ? "bg-gold-soft text-gold" : "text-ink-soft hover:bg-paper hover:text-ink"
      }`}
    >
      {children}
    </Link>
  );
}

type TabIcon = "dashboard" | "learn" | "catalog" | "journal" | "overlap" | "account";

const ICONS: Record<TabIcon, React.ReactNode> = {
  dashboard: (
    <>
      <path d="M3 11l9-7 9 7" />
      <path d="M5 10v10h14V10" />
    </>
  ),
  learn: (
    <>
      <path d="M3 7l9-4 9 4-9 4z" />
      <path d="M7 9v5c3 2 7 2 10 0V9" />
    </>
  ),
  catalog: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </>
  ),
  journal: (
    <>
      <path d="M6 3h10l3 3v15H6z" />
      <path d="M9 10h7M9 14h7" />
    </>
  ),
  overlap: (
    <>
      <circle cx="9" cy="12" r="5.5" />
      <circle cx="15" cy="12" r="5.5" />
    </>
  ),
  account: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" />
    </>
  ),
};

/** Barre d'onglets du bas, sur téléphone uniquement (cachée à partir de md). */
export function TabBar({ label, items }: { label: string; items: Array<{ href: string; label: string; icon: TabIcon }> }) {
  const pathname = usePathname() || "/";
  return (
    <nav
      aria-label={label}
      className="fixed inset-x-0 bottom-0 z-40 grid rounded-t-3xl border-t-2 border-line bg-white px-2 pt-1.5 pb-[calc(0.5rem+env(safe-area-inset-bottom))] shadow-[0_-6px_24px_rgba(11,24,48,0.08)] md:hidden"
      style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}
    >
      {items.map((item) => {
        const active = isActive(pathname, item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-2xl text-[11px] font-bold ${
              active ? "text-gold" : "text-ink-soft"
            }`}
          >
            <span className={`flex h-8 w-12 items-center justify-center rounded-full ${active ? "bg-gold-soft" : ""}`}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={active ? 2.3 : 2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                {ICONS[item.icon]}
              </svg>
            </span>
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
