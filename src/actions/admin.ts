"use server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { BUCKETS } from "@/lib/constants";
import type { Result } from "@/lib/types";
import { applicationSchema, categorySchema, settingsSchema } from "@/lib/validations/schemas";

type Sb = Awaited<ReturnType<typeof requireAdmin>>["supabase"];

function fieldErrors(err: { issues: { path: (string | number)[]; message: string }[] }): Record<string, string> {
  const out: Record<string, string> = {};
  for (const i of err.issues) {
    const key = i.path.join(".");
    if (!out[key]) out[key] = i.message;
  }
  return out;
}

async function log(sb: Sb, adminId: string, action: string, entity: string, entityId?: string, detail?: string) {
  await sb.from("admin_activity_logs").insert({
    admin_user_id: adminId, action, entity_type: entity, entity_id: entityId ?? null, detail: detail ?? null,
  });
}

/** Ambil path objek Storage dari URL publik bucket tertentu. */
function pathFromUrl(url: string | null | undefined, bucket: string): string | null {
  if (!url) return null;
  const part = url.split(`/object/public/${bucket}/`)[1];
  return part ? decodeURIComponent(part.split("?")[0]) : null;
}

function validIconUrl(url: string | null): boolean {
  if (!url) return true;
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  return !!base && url.startsWith(`${base}/storage/v1/object/public/${BUCKETS.icons}/`);
}

// ====================== APLIKASI ======================
export async function saveApplication(input: unknown): Promise<Result & { id?: string }> {
  const { supabase, adminId } = await requireAdmin();
  const parsed = applicationSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Periksa kembali isian formulir", errors: fieldErrors(parsed.error) };
  const d = parsed.data;

  if (!validIconUrl(d.icon_url)) return { ok: false, message: "URL icon tidak valid" };
  if (d.status === "published" && d.files.length === 0)
    return { ok: false, message: "Tambahkan minimal satu link download sebelum dipublikasikan", errors: { files: "Wajib" } };

  const dup = supabase.from("applications").select("id").eq("slug", d.slug);
  const { data: existingSlug } = await (d.id ? dup.neq("id", d.id) : dup).maybeSingle();
  if (existingSlug) return { ok: false, message: "Slug sudah dipakai aplikasi lain", errors: { slug: "Slug sudah dipakai" } };

  const row = {
    category_id: d.category_id, name_id: d.name_id, name_en: d.name_en, slug: d.slug,
    short_description_id: d.short_description_id || null, short_description_en: d.short_description_en || null,
    description_id: d.description_id || null, description_en: d.description_en || null,
    developer: d.developer || null, version: d.version || null, rating: d.rating,
    android_requirement: d.android_requirement || null,
    tutorial_url: d.tutorial_url || null, support_url: d.support_url || null,
    icon_url: d.icon_url, is_featured: d.is_featured, is_recommended: d.is_recommended, status: d.status,
  };

  let appId = d.id;
  let oldIcon: string | null = null;
  let oldShots: string[] = [];

  if (appId) {
    const { data: prev } = await supabase.from("applications").select("icon_url").eq("id", appId).maybeSingle();
    if (!prev) return { ok: false, message: "Aplikasi tidak ditemukan" };
    oldIcon = prev.icon_url;
    const { data: shots } = await supabase.from("application_screenshots").select("image_path").eq("application_id", appId);
    oldShots = (shots ?? []).map((s: { image_path: string }) => s.image_path);
    const { error } = await supabase.from("applications").update(row).eq("id", appId);
    if (error) return { ok: false, message: error.code === "23505" ? "Slug sudah dipakai" : error.message };
  } else {
    const { data, error } = await supabase.from("applications").insert(row).select("id").single();
    if (error || !data) return { ok: false, message: error?.code === "23505" ? "Slug sudah dipakai" : error?.message ?? "Gagal menyimpan" };
    appId = data.id as string;
  }

  // File / varian: ganti seluruhnya
  await supabase.from("application_files").delete().eq("application_id", appId);
  if (d.files.length) {
    const primaryIdx = Math.max(0, d.files.findIndex((f) => f.is_primary));
    const { error } = await supabase.from("application_files").insert(
      d.files.map((f, i) => ({
        application_id: appId, file_name: f.file_name, file_type: f.file_type || null, file_size: f.file_size || null,
        version: f.version || null, download_url: f.download_url, is_primary: i === primaryIdx,
      })),
    );
    if (error) {
      if (!d.id) await supabase.from("applications").delete().eq("id", appId);
      return { ok: false, message: `Gagal menyimpan file: ${error.message}` };
    }
  }

  // Screenshot: ganti seluruhnya, lalu hapus objek yang tidak dipakai lagi
  await supabase.from("application_screenshots").delete().eq("application_id", appId);
  if (d.screenshots.length) {
    const { error } = await supabase.from("application_screenshots").insert(
      d.screenshots.map((p, i) => ({ application_id: appId, image_path: p, sort_order: i })),
    );
    if (error) return { ok: false, message: `Gagal menyimpan screenshot: ${error.message}` };
  }
  const removedShots = oldShots.filter((p) => !d.screenshots.includes(p));
  if (removedShots.length) await supabase.storage.from(BUCKETS.screenshots).remove(removedShots);
  const oldIconPath = pathFromUrl(oldIcon, BUCKETS.icons);
  if (oldIconPath && oldIcon !== d.icon_url) await supabase.storage.from(BUCKETS.icons).remove([oldIconPath]);

  await log(supabase, adminId, d.id ? "update" : "create", "application", appId, d.name_id);
  revalidatePath("/admin", "layout");
  return { ok: true, id: appId, message: d.id ? "Perubahan disimpan" : "Aplikasi ditambahkan" };
}

export async function setApplicationStatus(id: string, status: "draft" | "published"): Promise<Result> {
  const { supabase, adminId } = await requireAdmin();
  if (status === "published") {
    const { count } = await supabase.from("application_files").select("id", { count: "exact", head: true }).eq("application_id", id);
    if (!count) return { ok: false, message: "Tambahkan link download dulu sebelum publish" };
  }
  const { error } = await supabase.from("applications").update({ status }).eq("id", id);
  if (error) return { ok: false, message: error.message };
  await log(supabase, adminId, status === "published" ? "publish" : "unpublish", "application", id);
  revalidatePath("/admin", "layout");
  return { ok: true, message: status === "published" ? "Dipublikasikan" : "Dijadikan draft" };
}

export async function deleteApplication(id: string): Promise<Result> {
  const { supabase, adminId } = await requireAdmin();
  const { data: app } = await supabase.from("applications").select("name_id,icon_url").eq("id", id).maybeSingle();
  if (!app) return { ok: false, message: "Aplikasi tidak ditemukan" };
  const { data: shots } = await supabase.from("application_screenshots").select("image_path").eq("application_id", id);

  const { error } = await supabase.from("applications").delete().eq("id", id);
  if (error) return { ok: false, message: error.message };

  // Hapus file Storage setelah baris database berhasil dihapus (file milik aplikasi ini saja).
  const iconPath = pathFromUrl(app.icon_url, BUCKETS.icons);
  if (iconPath) await supabase.storage.from(BUCKETS.icons).remove([iconPath]);
  const shotPaths = (shots ?? []).map((s: { image_path: string }) => s.image_path);
  if (shotPaths.length) await supabase.storage.from(BUCKETS.screenshots).remove(shotPaths);

  await log(supabase, adminId, "delete", "application", id, app.name_id);
  revalidatePath("/admin", "layout");
  return { ok: true, message: "Aplikasi dihapus" };
}

export async function updateRating(fd: FormData): Promise<Result> {
  const { supabase, adminId } = await requireAdmin();
  const id = String(fd.get("id") ?? "");
  const rating = Number(fd.get("rating"));
  if (!id || Number.isNaN(rating) || rating < 0 || rating > 5) return { ok: false, message: "Rating harus 0 sampai 5" };
  const { error } = await supabase.from("applications").update({ rating }).eq("id", id);
  if (error) return { ok: false, message: error.message };
  await log(supabase, adminId, "update", "rating", id, String(rating));
  revalidatePath("/admin", "layout");
  return { ok: true, message: "Rating disimpan" };
}

// ====================== KATEGORI ======================
export async function saveCategory(fd: FormData): Promise<Result> {
  const { supabase, adminId } = await requireAdmin();
  const parsed = categorySchema.safeParse({
    name_id: fd.get("name_id") ?? "", name_en: fd.get("name_en") ?? "", slug: fd.get("slug") ?? "",
    description_id: fd.get("description_id") ?? "", description_en: fd.get("description_en") ?? "",
    icon: fd.get("icon") ?? "package", is_active: fd.get("is_active") === "on", sort_order: fd.get("sort_order") ?? 0,
  });
  if (!parsed.success) return { ok: false, message: "Periksa kembali isian", errors: fieldErrors(parsed.error) };
  const d = parsed.data;
  const id = String(fd.get("id") ?? "");
  const row = { ...d, description_id: d.description_id || null, description_en: d.description_en || null };

  const { error } = id
    ? await supabase.from("categories").update(row).eq("id", id)
    : await supabase.from("categories").insert(row);
  if (error) return { ok: false, message: error.code === "23505" ? "Slug kategori sudah dipakai" : error.message };
  await log(supabase, adminId, id ? "update" : "create", "category", id || undefined, d.name_id);
  revalidatePath("/admin", "layout");
  return { ok: true, message: "Kategori disimpan" };
}

export async function deleteCategory(id: string): Promise<Result> {
  const { supabase, adminId } = await requireAdmin();
  const { error } = await supabase.from("categories").delete().eq("id", id);
  if (error) return { ok: false, message: error.message };
  await log(supabase, adminId, "delete", "category", id);
  revalidatePath("/admin", "layout");
  return { ok: true, message: "Kategori dihapus" };
}

// ====================== PENGATURAN ======================
export async function saveSettings(fd: FormData): Promise<Result> {
  const { supabase, adminId } = await requireAdmin();
  const raw: Record<string, unknown> = {};
  for (const k of Object.keys(settingsSchema.shape)) raw[k] = fd.get(k) ?? "";
  const parsed = settingsSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, message: "Periksa kembali isian", errors: fieldErrors(parsed.error) };

  const base = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  for (const k of ["logo_url", "favicon_url", "og_image_url"] as const) {
    const v = parsed.data[k];
    if (v && !v.startsWith(`${base}/storage/v1/object/public/${BUCKETS.assets}/`)) return { ok: false, message: "URL gambar tidak valid" };
  }

  const { data: prev } = await supabase.from("website_settings").select("setting_key,setting_value");
  const old: Record<string, string> = {};
  for (const r of prev ?? []) old[r.setting_key] = typeof r.setting_value === "string" ? r.setting_value : "";

  const rows = Object.entries(parsed.data).map(([setting_key, setting_value]) => ({ setting_key, setting_value }));
  const { error } = await supabase.from("website_settings").upsert(rows, { onConflict: "setting_key" });
  if (error) return { ok: false, message: error.message };

  const stale: string[] = [];
  for (const k of ["logo_url", "favicon_url", "og_image_url"] as const) {
    const p = pathFromUrl(old[k], BUCKETS.assets);
    if (p && old[k] !== parsed.data[k]) stale.push(p);
  }
  if (stale.length) await supabase.storage.from(BUCKETS.assets).remove(stale);

  await log(supabase, adminId, "update", "settings");
  revalidatePath("/", "layout");
  return { ok: true, message: "Pengaturan disimpan" };
}

// ====================== FILE MANAGER ======================
export async function deleteStorageFile(bucket: string, path: string): Promise<Result> {
  const { supabase, adminId } = await requireAdmin();
  if (!Object.values(BUCKETS).includes(bucket as (typeof BUCKETS)[keyof typeof BUCKETS])) return { ok: false, message: "Bucket tidak valid" };

  // Jangan hapus file yang masih dipakai.
  const full = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${bucket}/${path}`;
  const [{ count: a }, { count: b }, { count: c }] = await Promise.all([
    supabase.from("applications").select("id", { count: "exact", head: true }).eq("icon_url", full),
    supabase.from("application_screenshots").select("id", { count: "exact", head: true }).eq("image_path", path),
    supabase.from("website_settings").select("id", { count: "exact", head: true }).eq("setting_value", JSON.stringify(full)),
  ]);
  if ((a ?? 0) + (b ?? 0) + (c ?? 0) > 0) return { ok: false, message: "File masih dipakai, tidak bisa dihapus" };

  const { error } = await supabase.storage.from(bucket).remove([path]);
  if (error) return { ok: false, message: error.message };
  await log(supabase, adminId, "delete", "file", undefined, `${bucket}/${path}`);
  revalidatePath("/admin/files");
  return { ok: true, message: "File dihapus" };
}

// ====================== PROFIL ======================
export async function changePassword(fd: FormData): Promise<Result> {
  const { supabase, adminId } = await requireAdmin();
  const pw = String(fd.get("password") ?? "");
  const confirm = String(fd.get("confirm") ?? "");
  if (pw.length < 8) return { ok: false, message: "Password minimal 8 karakter" };
  if (pw !== confirm) return { ok: false, message: "Konfirmasi password tidak sama" };
  const { error } = await supabase.auth.updateUser({ password: pw });
  if (error) return { ok: false, message: error.message };
  await log(supabase, adminId, "update", "password");
  return { ok: true, message: "Password diperbarui" };
}
