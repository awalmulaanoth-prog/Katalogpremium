import { createClient } from "@/lib/supabase/server";
import type { AppDetail, AppListItem, Category } from "@/lib/types";

const APP_COLS =
  "id,slug,name_id,name_en,short_description_id,short_description_en,version,rating,icon_url,is_featured,is_recommended,download_count,updated_at,published_at,category:categories(id,slug,name_id,name_en,icon)";

export const PAGE_SIZE = 12;
export type Sort = "newest" | "popular" | "rating" | "az";

export function cleanQuery(q: string | undefined | null) {
  return (q ?? "").replace(/[%_,()*\\"'\u0000]/g, " ").replace(/\s+/g, " ").trim().slice(0, 60);
}

export async function getCategories(): Promise<Category[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("categories").select("*").eq("is_active", true).order("sort_order");
  return (data ?? []) as Category[];
}

export async function listApps(opts: {
  q?: string; category?: string; rating?: number; sort?: Sort; page?: number; pageSize?: number;
}): Promise<{ items: AppListItem[]; total: number }> {
  const supabase = await createClient();
  const pageSize = opts.pageSize ?? PAGE_SIZE;
  const page = Math.max(1, opts.page ?? 1);

  let query = supabase.from("applications").select(APP_COLS, { count: "exact" }).eq("status", "published");

  if (opts.category) {
    const { data: c } = await supabase.from("categories").select("id").eq("slug", opts.category).maybeSingle();
    if (!c) return { items: [], total: 0 };
    query = query.eq("category_id", c.id);
  }

  const s = cleanQuery(opts.q);
  if (s) {
    const { data: cats } = await supabase
      .from("categories").select("id").or(`name_id.ilike.%${s}%,name_en.ilike.%${s}%`);
    const parts = [
      `name_id.ilike.%${s}%`, `name_en.ilike.%${s}%`,
      `short_description_id.ilike.%${s}%`, `short_description_en.ilike.%${s}%`,
      `developer.ilike.%${s}%`,
    ];
    const ids = (cats ?? []).map((c: { id: string }) => c.id);
    if (ids.length) parts.push(`category_id.in.(${ids.join(",")})`);
    query = query.or(parts.join(","));
  }

  if (opts.rating && opts.rating > 0) query = query.gte("rating", opts.rating);

  switch (opts.sort) {
    case "popular": query = query.order("download_count", { ascending: false }).order("published_at", { ascending: false }); break;
    case "rating": query = query.order("rating", { ascending: false }).order("download_count", { ascending: false }); break;
    case "az": query = query.order("name_id", { ascending: true }); break;
    default: query = query.order("published_at", { ascending: false, nullsFirst: false });
  }

  const from = (page - 1) * pageSize;
  const { data, count } = await query.range(from, from + pageSize - 1);
  return { items: (data ?? []) as unknown as AppListItem[], total: count ?? 0 };
}

export async function getHomeData() {
  const supabase = await createClient();
  const base = () => supabase.from("applications").select(APP_COLS).eq("status", "published");
  const [featured, latest, popular, recommended, categories] = await Promise.all([
    base().eq("is_featured", true).order("published_at", { ascending: false }).limit(8),
    base().order("updated_at", { ascending: false }).limit(8),
    base().order("download_count", { ascending: false }).order("published_at", { ascending: false }).limit(8),
    base().eq("is_recommended", true).order("published_at", { ascending: false }).limit(8),
    getCategories(),
  ]);
  return {
    featured: (featured.data ?? []) as unknown as AppListItem[],
    latest: (latest.data ?? []) as unknown as AppListItem[],
    popular: (popular.data ?? []) as unknown as AppListItem[],
    recommended: (recommended.data ?? []) as unknown as AppListItem[],
    categories,
  };
}

/** Detail memakai RLS: pengunjung hanya melihat yang published, admin yang login bisa melihat draft (pratinjau). */
export async function getApp(slug: string): Promise<AppDetail | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("applications")
    .select(`${APP_COLS},description_id,description_en,developer,android_requirement,status,tutorial_url,support_url,files:application_files(id,file_name,file_type,file_size,version,download_url,is_primary),screenshots:application_screenshots(id,image_path,sort_order)`)
    .eq("slug", slug)
    .maybeSingle();
  if (!data) return null;
  const app = data as unknown as AppDetail;
  app.files = [...(app.files ?? [])].sort((a, b) => Number(b.is_primary) - Number(a.is_primary));
  app.screenshots = [...(app.screenshots ?? [])].sort((a, b) => a.sort_order - b.sort_order);
  return app;
}

export async function getRelated(app: AppListItem) {
  if (!app.category) return [];
  const supabase = await createClient();
  const { data } = await supabase
    .from("applications").select(APP_COLS).eq("status", "published")
    .eq("category_id", app.category.id).neq("id", app.id)
    .order("download_count", { ascending: false }).limit(4);
  return (data ?? []) as unknown as AppListItem[];
}

export async function suggestApps(q: string) {
  const { items } = await listApps({ q, pageSize: 6, sort: "popular" });
  return items;
}

export function storageUrl(bucket: string, path: string) {
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${bucket}/${path}`;
}
