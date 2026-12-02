import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

export type Settings = Record<string, string>;

export const getSettings = cache(async (): Promise<Settings> => {
  try {
    const supabase = await createClient();
    const { data } = await supabase.from("website_settings").select("setting_key,setting_value");
    const out: Settings = {};
    for (const r of data ?? []) out[r.setting_key] = typeof r.setting_value === "string" ? r.setting_value : "";
    return out;
  } catch {
    return {};
  }
});

export function siteName(s: Settings) {
  return s.site_name || "KATALOG PREMIUM";
}
