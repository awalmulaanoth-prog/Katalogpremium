import { notFound } from "next/navigation";
import { ApplicationForm, type AppFormInitial } from "@/components/admin/application-form";
import { requireAdmin } from "@/lib/auth";
import { getL } from "@/lib/i18n/server";

export default async function EditApplicationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase } = await requireAdmin();
  const { l } = await getL();
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const [{ data: app }, { data: cats }] = await Promise.all([
    supabase.from("applications")
      .select("*,files:application_files(*),screenshots:application_screenshots(image_path,sort_order)").eq("id", id).maybeSingle(),
    supabase.from("categories").select("id,name_id,name_en").order("sort_order"),
  ]);
  if (!app) notFound();

  const s = (v: string | null) => v ?? "";
  const initial: AppFormInitial = {
    id: app.id, name_id: app.name_id, name_en: app.name_en, slug: app.slug, category_id: s(app.category_id),
    short_description_id: s(app.short_description_id), short_description_en: s(app.short_description_en),
    description_id: s(app.description_id), description_en: s(app.description_en),
    developer: s(app.developer), version: s(app.version), rating: Number(app.rating), android_requirement: s(app.android_requirement),
    status: app.status, is_featured: app.is_featured, is_recommended: app.is_recommended,
    tutorial_url: s(app.tutorial_url), support_url: s(app.support_url), icon_url: app.icon_url,
    screenshots: [...app.screenshots].sort((a: { sort_order: number }, b: { sort_order: number }) => a.sort_order - b.sort_order).map((x: { image_path: string }) => x.image_path),
    files: [...app.files].sort((a: { is_primary: boolean }, b: { is_primary: boolean }) => Number(b.is_primary) - Number(a.is_primary)).map((f: Record<string, string | boolean | null>) => ({
      file_name: String(f.file_name ?? ""), file_type: String(f.file_type ?? ""), file_size: String(f.file_size ?? ""),
      version: String(f.version ?? ""), download_url: String(f.download_url ?? ""), is_primary: Boolean(f.is_primary),
    })),
  };
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-extrabold tracking-tight">{l("Edit Aplikasi", "Edit Application")}</h1>
      <ApplicationForm initial={initial} categories={cats ?? []} />
    </div>
  );
}
