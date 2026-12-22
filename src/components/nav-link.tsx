"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** Lien de navigation de l'en-tête : la rubrique en cours est soulignée d'or (aria-current). */
export function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  const pathname = usePathname() || "/";
  const active = pathname === href || pathname.startsWith(`${href}/`);
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`relative whitespace-nowrap py-1 text-sm transition-colors ${
        active
          ? "text-white after:absolute after:inset-x-0 after:-bottom-0.5 after:h-[2px] after:rounded-full after:bg-aurore"
          : "text-white/65 hover:text-white"
      }`}
    >
      {children}
    </Link>
  );
}
