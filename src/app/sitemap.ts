import type { MetadataRoute } from "next";
import { createClient } from "@supabase/supabase-js";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
  const entries: MetadataRoute.Sitemap = [{ url: base, changeFrequency: "daily" }, { url: `${base}/catalog`, changeFrequency: "daily" }];
  try {
    const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
    const { data } = await sb.from("applications").select("slug,updated_at").eq("status", "published").limit(5000);
    for (const a of data ?? []) entries.push({ url: `${base}/apps/${a.slug}`, lastModified: a.updated_at });
  } catch {}
  return entries;
}
