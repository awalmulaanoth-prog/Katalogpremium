import Link from "next/link";
import { ExternalLink, Pencil, Plus, Star } from "lucide-react";
import { setApplicationStatus, deleteApplication } from "@/actions/admin";
import { ActionButton, ConfirmButton } from "@/components/admin/action-buttons";
import { AppIcon } from "@/components/app-icon";
import { buttonCls, EmptyState, inputCls, selectCls } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { cleanQuery } from "@/lib/data";
import { getL } from "@/lib/i18n/server";
import { loc } from "@/lib/types";

const PAGE = 10;
type SP = { q?: string; category?: string; status?: string; sort?: string; page?: string };
type Row = {
  id: string; slug: string; name_id: string; name_en: string; version: string | null; rating: number; status: string;
  icon_url: string | null; updated_at: string; category: { name_id: string; name_en: string } | null;
};

export default async function ApplicationsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const { supabase } = await requireAdmin();
  const { l, locale } = await getL();
  const page = Math.max(1, parseInt(sp.page ?? "1", 10) || 1);
  const sort = ["updated", "name", "rating", "popular"].includes(sp.sort ?? "") ? sp.sort! : "updated";

  let query = supabase.from("applications")
    .select("id,slug,name_id,name_en,version,rating,status,icon_url,updated_at,category:categories(name_id,name_en)", { count: "exact" });
  const q = cleanQuery(sp.q);
  if (q) query = query.or(`name_id.ilike.%${q}%,name_en.ilike.%${q}%`);
  if (sp.category) query = query.eq("category_id", sp.category);
  if (sp.status === "draft" || sp.status === "published") query = query.eq("status", sp.status);
  query = sort === "name" ? query.order("name_id") : sort === "rating" ? query.order("rating", { ascending: false })
    : sort === "popular" ? query.order("download_count", { ascending: false }) : query.order("updated_at", { ascending: false });
  const from = (page - 1) * PAGE;

  const [{ data, count }, { data: cats }] = await Promise.all([
    query.range(from, from + PAGE - 1),
    supabase.from("categories").select("id,name_id,name_en").order("sort_order"),
  ]);
  const rows = (data ?? []) as unknown as Row[];
  const pages = Math.max(1, Math.ceil((count ?? 0) / PAGE));
  const href = (p: number) => {
    const u = new URLSearchParams();
    for (const k of ["q", "category", "status", "sort"] as const) if (sp[k]) u.set(k, sp[k]!);
    if (p > 1) u.set("page", String(p));
    return `/admin/applications${u.toString() ? `?${u}` : ""}`;
  };
  const fmt = (d: string) => new Date(d).toLocaleDateString(locale === "en" ? "en-US" : "id-ID", { day: "numeric", month: "short", year: "numeric" });

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold tracking-tight">{l("Kelola Aplikasi", "Manage Applications")}</h1>
        <Link href="/admin/applications/new" className={buttonCls("primary", "md")}><Plus className="h-4 w-4" /> {l("Tambah", "Add")}</Link>
      </div>

      <form action="/admin/applications" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_170px_150px_150px_auto]">
        <input name="q" defaultValue={sp.q ?? ""} placeholder={l("Cari nama...", "Search name...")} className={inputCls} />
        <select name="category" defaultValue={sp.category ?? ""} className={selectCls}>
          <option value="">{l("Semua kategori", "All categories")}</option>
          {(cats ?? []).map((c: { id: string; name_id: string; name_en: string }) => <option key={c.id} value={c.id}>{loc(locale, c.name_id, c.name_en)}</option>)}
        </select>
        <select name="status" defaultValue={sp.status ?? ""} className={selectCls}>
          <option value="">{l("Semua status", "All statuses")}</option><option value="published">Published</option><option value="draft">Draft</option>
        </select>
        <select name="sort" defaultValue={sort} className={selectCls}>
          <option value="updated">{l("Terbaru diubah", "Recently updated")}</option><option value="name">A-Z</option>
          <option value="rating">Rating</option><option value="popular">{l("Terpopuler", "Most popular")}</option>
        </select>
        <button type="submit" className={buttonCls("ghost", "md")}>{l("Terapkan", "Apply")}</button>
      </form>

      {rows.length === 0 ? (
        <EmptyState title={l("Tidak ada aplikasi", "No applications")} hint={l("Tambahkan aplikasi pertama atau ubah filter.", "Add your first application or change the filters.")}>
          <Link href="/admin/applications/new" className={buttonCls("primary", "md")}>{l("Tambah aplikasi", "Add application")}</Link>
        </EmptyState>
      ) : (
        <div className="gradient-border overflow-hidden rounded-2xl">
          <div className="hidden grid-cols-[2.5fr_1.2fr_0.7fr_0.7fr_0.9fr_1fr_2fr] gap-3 border-b border-border px-4 py-3 text-xs font-semibold uppercase tracking-wide text-muted lg:grid">
            <span>{l("Nama", "Name")}</span><span>{l("Kategori", "Category")}</span><span>{l("Versi", "Version")}</span><span>Rating</span><span>Status</span><span>{l("Diubah", "Updated")}</span><span className="text-right">{l("Aksi", "Actions")}</span>
          </div>
          <ul className="divide-y divide-border">
            {rows.map((r) => {
              const name = loc(locale, r.name_id, r.name_en);
              const pub = r.status === "published";
              return (
                <li key={r.id} className="grid gap-3 px-4 py-3 lg:grid-cols-[2.5fr_1.2fr_0.7fr_0.7fr_0.9fr_1fr_2fr] lg:items-center">
                  <div className="flex min-w-0 items-center gap-3">
                    <AppIcon url={r.icon_url} name={name} size={40} />
                    <span className="truncate text-sm font-semibold">{name}</span>
                  </div>
                  <span className="truncate text-sm text-muted">{r.category ? loc(locale, r.category.name_id, r.category.name_en) : "-"}</span>
                  <span className="text-sm text-muted">{r.version ? `v${r.version}` : "-"}</span>
                  <span className="inline-flex items-center gap-1 text-sm"><Star className="h-3.5 w-3.5 fill-yellow-400 text-yellow-400" />{Number(r.rating).toFixed(1)}</span>
                  <span><span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${pub ? "bg-success/15 text-success" : "bg-yellow-500/15 text-yellow-500"}`}>{pub ? "Published" : "Draft"}</span></span>
                  <span className="text-xs text-muted">{fmt(r.updated_at)}</span>
                  <div className="flex flex-wrap gap-2 lg:justify-end">
                    <Link href={`/admin/applications/${r.id}/edit`} className={buttonCls("subtle", "sm")}><Pencil className="h-3.5 w-3.5" /> Edit</Link>
                    <Link href={`/apps/${r.slug}`} target="_blank" className={buttonCls("subtle", "sm")}><ExternalLink className="h-3.5 w-3.5" /> Preview</Link>
                    <ActionButton action={setApplicationStatus.bind(null, r.id, pub ? "draft" : "published")}>{pub ? "Unpublish" : "Publish"}</ActionButton>
                    <ConfirmButton action={deleteApplication.bind(null, r.id)} title={l("Hapus aplikasi?", "Delete application?")} message={l(`“${name}” beserta icon dan screenshot-nya akan dihapus permanen.`, `“${name}” and its icon and screenshots will be permanently deleted.`)}>{l("Hapus", "Delete")}</ConfirmButton>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {pages > 1 && (
        <nav className="flex items-center justify-center gap-3">
          {page > 1 ? <Link href={href(page - 1)} className={buttonCls("ghost", "sm")}>{l("Sebelumnya", "Previous")}</Link> : <span />}
          <span className="text-sm text-muted">{page} / {pages}</span>
          {page < pages ? <Link href={href(page + 1)} className={buttonCls("ghost", "sm")}>{l("Berikutnya", "Next")}</Link> : <span />}
        </nav>
      )}
    </div>
  );
}
