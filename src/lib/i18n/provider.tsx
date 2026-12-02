"use client";
import { createContext, useContext, useMemo } from "react";
import type { Locale } from "@/lib/constants";
import { dicts, type Dict } from "@/lib/i18n/dict";

type Ctx = { locale: Locale; dict: Dict; l: (idText: string, enText: string) => string };
const I18nContext = createContext<Ctx>({
  locale: "id",
  dict: dicts.id,
  l: (idText) => idText,
});

export function I18nProvider({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  const value = useMemo<Ctx>(
    () => ({ locale, dict: dicts[locale], l: (idText, enText) => (locale === "en" ? enText : idText) }),
    [locale],
  );
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export const useI18n = () => useContext(I18nContext);
