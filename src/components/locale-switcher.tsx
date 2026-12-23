"use client";

import { usePathname } from "next/navigation";
import { setLocale } from "@/app/actions/locale";
import { fmt, LOCALE_NAMES, LOCALES } from "@/lib/i18n/config";
import { useI18n } from "@/components/i18n-provider";

/**
 * Sélecteur FR / EN / ES. Formulaire natif (fonctionne sans JavaScript) ;
 * avec JavaScript, la page courante et ses paramètres sont conservés au retour.
 */
export function LocaleSwitcher({ variant = "compact" }: { variant?: "compact" | "settings" }) {
  const { locale, t } = useI18n();
  const pathname = usePathname() || "/";
  return (
    <form
      action={setLocale}
      className={variant === "compact" ? "flex items-center gap-1" : "flex flex-wrap items-center gap-2"}
      aria-label={t.common.locale.label}
      onSubmit={(e) => {
        const input = e.currentTarget.elements.namedItem("returnTo");
        if (input instanceof HTMLInputElement) input.value = `${window.location.pathname}${window.location.search}`;
      }}
    >
      <input type="hidden" name="returnTo" defaultValue={pathname} />
      {variant === "settings" && <span className="text-sm">{fmt(t.common.locale.current, { name: LOCALE_NAMES[locale] })}</span>}
      {LOCALES.map((l) => (
        <button
          key={l}
          type="submit"
          name="locale"
          value={l}
          lang={l}
          aria-pressed={l === locale}
          title={fmt(t.common.locale.switchTo, { name: LOCALE_NAMES[l] })}
          className={
            variant === "compact"
              ? `min-h-9 rounded-full px-2 text-xs font-extrabold tracking-wide ${l === locale ? "bg-gold-soft text-gold" : "text-ink-soft hover:text-ink"}`
              : l === locale
                ? "btn"
                : "btn-secondary"
          }
        >
          {variant === "compact" ? l.toUpperCase() : `${l.toUpperCase()} · ${LOCALE_NAMES[l]}`}
        </button>
      ))}
    </form>
  );
}
