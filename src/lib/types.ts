import type { Locale } from "@/lib/constants";

export type CategoryLite = { id: string; slug: string; name_id: string; name_en: string; icon: string };
export type Category = CategoryLite & {
  description_id: string | null;
  description_en: string | null;
  is_active: boolean;
  sort_order: number;
};

export type AppListItem = {
  id: string;
  slug: string;
  name_id: string;
  name_en: string;
  short_description_id: string | null;
  short_description_en: string | null;
  version: string | null;
  rating: number;
  icon_url: string | null;
  is_featured: boolean;
  is_recommended: boolean;
  download_count: number;
  updated_at: string;
  published_at: string | null;
  category: CategoryLite | null;
};

export type AppFile = {
  id: string;
  file_name: string;
  file_type: string | null;
  file_size: string | null;
  version: string | null;
  download_url: string;
  is_primary: boolean;
};

export type AppDetail = AppListItem & {
  description_id: string | null;
  description_en: string | null;
  developer: string | null;
  android_requirement: string | null;
  status: "draft" | "published";
  tutorial_url: string | null;
  support_url: string | null;
  files: AppFile[];
  screenshots: { id: string; image_path: string; sort_order: number }[];
};

/** Pilih teks sesuai bahasa, dengan fallback ke bahasa lain. */
export function loc(locale: Locale, id?: string | null, en?: string | null): string {
  return (locale === "en" ? en || id : id || en) || "";
}

export type Result = { ok: boolean; message?: string; errors?: Record<string, string> };
