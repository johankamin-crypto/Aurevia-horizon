"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/**
 * Bouton flottant d'accès au guide pédagogique, sur les pages membre.
 * Placé au-dessus de la barre d'onglets sur téléphone ; masqué sur la page du guide.
 */
export function GuideFab({ label }: { label: string }) {
  const pathname = usePathname();
  if (pathname === "/guide" || pathname.startsWith("/guide/")) return null;
  return (
    <Link
      href="/guide"
      aria-label={label}
      title={label}
      className="fixed bottom-24 right-4 z-30 flex h-14 w-14 items-center justify-center rounded-full bg-ink text-white shadow-[0_6px_20px_rgba(11,24,48,0.35)] transition-transform hover:scale-105 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold md:bottom-6 md:right-6"
    >
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z" />
        <path d="M9.5 9.5a2.5 2.5 0 0 1 4.9.7c0 1.6-2.4 2-2.4 3.3" />
        <path d="M12 16.5h.01" />
      </svg>
    </Link>
  );
}
