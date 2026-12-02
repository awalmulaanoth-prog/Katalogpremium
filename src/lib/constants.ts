export const BUCKETS = {
  icons: "app-icons",
  screenshots: "app-screenshots",
  assets: "website-assets",
} as const;

const MB = 1024 * 1024;

// Harus sama dengan batas bucket di migrasi SQL. Paket gratis Supabase: maks 50 MB per file.
export const UPLOAD_RULES = {
  icon: { maxBytes: 5 * MB, mimes: ["image/webp", "image/png", "image/jpeg"], exts: ["webp", "png", "jpg", "jpeg"] },
  screenshot: { maxBytes: 8 * MB, mimes: ["image/webp", "image/png", "image/jpeg"], exts: ["webp", "png", "jpg", "jpeg"] },
  asset: { maxBytes: 5 * MB, mimes: ["image/webp", "image/png", "image/jpeg"], exts: ["webp", "png", "jpg", "jpeg"] },
} as const;

export const LOCALES = ["id", "en"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "id";

