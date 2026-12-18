"use client";

import { createContext, useContext } from "react";
import type { Locale } from "@/lib/i18n/config";
import type { Messages } from "@/lib/i18n/messages";
import { translatePhrase } from "@/lib/i18n/phrases";

interface I18nValue {
  locale: Locale;
  t: Messages;
  /** Traduit un message renvoyé par une server action (rédigé en français côté serveur). */
  tr: (message: string | undefined | null) => string;
}

const I18nContext = createContext<I18nValue | null>(null);

/** Fournit aux composants client la langue et le dictionnaire de CETTE langue uniquement. */
export function I18nProvider({ locale, messages, children }: { locale: Locale; messages: Messages; children: React.ReactNode }) {
  const value: I18nValue = { locale, t: messages, tr: (m) => translatePhrase(m, locale) };
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  const v = useContext(I18nContext);
  if (!v) throw new Error("useI18n doit être utilisé sous <I18nProvider>");
  return v;
}
