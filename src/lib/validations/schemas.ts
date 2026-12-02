import { z } from "zod";
import { UPLOAD_RULES } from "@/lib/constants";

export const slugSchema = z
  .string().trim().min(2, "Slug minimal 2 karakter").max(80)
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Slug hanya huruf kecil, angka, dan tanda hubung");

const text = (max: number) => z.string().trim().max(max);
const optionalUrl = z
  .string().trim().max(2048)
  .refine((v) => v === "" || /^https?:\/\/\S+$/i.test(v), "URL harus diawali http:// atau https://");

export const categorySchema = z.object({
  name_id: text(80).min(1, "Wajib diisi"),
  name_en: text(80).min(1, "Wajib diisi"),
  slug: slugSchema,
  description_id: text(300),
  description_en: text(300),
  icon: text(40).min(1),
  is_active: z.boolean(),
  sort_order: z.coerce.number().int().min(0).max(9999),
});

export const fileSchema = z.object({
  file_name: text(120).min(1, "Nama file wajib diisi"),
  file_type: text(20),
  file_size: text(30),
  version: text(40),
  download_url: z.string().trim().max(2048).regex(/^https?:\/\/\S+$/i, "Link download harus http(s)://"),
  is_primary: z.boolean(),
});

export const applicationSchema = z.object({
  id: z.string().uuid().optional(),
  name_id: text(120).min(1, "Wajib diisi"),
  name_en: text(120).min(1, "Wajib diisi"),
  slug: slugSchema,
  category_id: z.string().uuid("Pilih kategori"),
  short_description_id: text(200),
  short_description_en: text(200),
  description_id: text(10000),
  description_en: text(10000),
  developer: text(120),
  version: text(40),
  rating: z.coerce.number().min(0, "Minimal 0").max(5, "Maksimal 5"),
  android_requirement: text(60),
  status: z.enum(["draft", "published"]),
  is_featured: z.boolean(),
  is_recommended: z.boolean(),
  tutorial_url: optionalUrl,
  support_url: optionalUrl,
  icon_url: z.string().max(2048).nullable(),
  screenshots: z.array(z.string().regex(/^[a-z0-9-]+\/[A-Za-z0-9._-]+$/)).max(8),
  files: z.array(fileSchema).max(10),
});

export const settingsSchema = z.object({
  site_name: text(80).min(1, "Wajib diisi"),
  site_description: text(300),
  default_language: z.enum(["id", "en"]),
  default_theme: z.enum(["dark", "light"]),
  tutorial_url: optionalUrl,
  support_url: optionalUrl,
  social_telegram: optionalUrl,
  social_whatsapp: optionalUrl,
  social_instagram: optionalUrl,
  social_youtube: optionalUrl,
  seo_title: text(120),
  seo_description: text(300),
  seo_keywords: text(300),
  site_url: optionalUrl,
  footer_description: text(300),
  copyright_text: text(200),
  footer_links: text(1000),
  logo_url: z.string().max(2048),
  favicon_url: z.string().max(2048),
  og_image_url: z.string().max(2048),
});

export type UploadKind = keyof typeof UPLOAD_RULES;

/** Validasi file gambar sebelum diproses. Mengembalikan pesan error atau null jika valid. */
export function validateImage(kind: UploadKind, file: { name: string; size: number; type: string }): string | null {
  const rule = UPLOAD_RULES[kind];
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  if (!(rule.exts as readonly string[]).includes(ext)) return `Ekstensi .${ext} tidak diizinkan (gunakan PNG, JPG, atau WebP)`;
  if (!(rule.mimes as readonly string[]).includes(file.type)) return `Tipe file ${file.type || "tidak dikenal"} tidak diizinkan`;
  if (file.size > rule.maxBytes) return `Ukuran maksimum ${Math.round(rule.maxBytes / 1024 / 1024)} MB`;
  return null;
}
