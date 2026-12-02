import { cookies } from "next/headers";
import { dicts } from "@/lib/i18n/dict";
import { getSettings } from "@/lib/settings";
import type { Locale } from "@/lib/constants";

export async function getLocale(): Promise<Locale> {
  const c = (await cookies()).get("kp-locale")?.value;
  if (c === "id" || c === "en") return c;
  const s = await getSettings();
  return s.default_language === "en" ? "en" : "id";
}

export async function getDict() {
  const locale = await getLocale();
  return { locale, dict: dicts[locale] };
}

/** Helper terjemahan inline untuk UI admin: l("teks id", "english text"). */
export async function getL() {
  const locale = await getLocale();
  return { locale, l: (idText: string, enText: string) => (locale === "en" ? enText : idText) };
}
