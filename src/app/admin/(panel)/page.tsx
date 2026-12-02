import Link from "next/link";
import { Boxes, Download, EyeOff, FileText, Gamepad2, Globe, Sparkles } from "lucide-react";
import { AppIcon } from "@/components/app-icon";
import { BarChart } from "@/components/admin/charts";
import { requireAdmin } from "@/lib/auth";
import { getL } from "@/lib/i18n/server";
import { loc } from "@/lib/types";

type Row = { id: string; slug: string; name_id: string; name_en: string; icon_url: string | null; download_count: number; updated_at: string; version: string | null };

export default async function DashboardPage() {
  const { supabase } = await requireAdmin();
  const { l, locale } = await getL();
  const since = new Date(Date.now() - 13 * 864e5);
  since.setHours(0, 0, 0, 0);
  const cnt = (f?: (q: any) => any) => { // eslint-disable-line @typescript-eslint/no-explicit-any
    const q = supabase.from("applications").select("id", { count: "exact", head: true });
    return (f ? f(q) : q).then((r: { count: number | null }) => r.count ?? 0);
  };
  const cols = "id,slug,name_id,name_en,icon_url,download_count,updated_at,version";

  const [{ data: gameCat }, total, published, drafts, featured, files, { data: dl }, { data: events }, { data: recent }, { data: updated }, { data: popular }, { data: logs }] = await Promise.all([
    supabase.from("categories").select("id").eq("slug", "game-android").maybeSingle(),
    cnt(), cnt((q) => q.eq("status", "published")), cnt((q) => q.eq("status", "draft")), cnt((q) => q.eq("is_featured", true)),
    supabase.from("application_files").select("id", { count: "exact", head: true }).then((r) => r.count ?? 0),
    supabase.from("applications").select("download_count").limit(10000),
    supabase.from("download_events").select("created_at").gte("created_at", since.toISOString()).limit(20000),
    supabase.from("applications").select(cols).order("created_at", { ascending: false }).limit(5),
    supabase.from("applications").select(cols).order("updated_at", { ascending: false }).limit(5),
    supabase.from("applications").select(cols).order("download_count", { ascending: false }).limit(5),
    supabase.from("admin_activity_logs").select("id,action,entity_type,detail,created_at").order("created_at", { ascending: false }).limit(8),
  ]);
  const games = gameCat ? await cnt((q) => q.eq("category_id", gameCat.id)) : 0;
  const totalDownloads = (dl ?? []).reduce((a: number, r: { download_count: number }) => a + Number(r.download_count), 0);

  const days = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(since.getTime() + i * 864e5);
    return { key: d.toDateString(), label: String(d.getDate()), value: 0 };
  });
  for (const e of events ?? []) {
    const k = new Date(e.created_at).toDateString();
    const day = days.find((d) => d.key === k);
    if (day) day.value++;
  }

  const stats = [
    { label: l("Total aplikasi", "Total apps"), value: total, icon: Boxes },
    { label: l("Total game", "Total games"), value: games, icon: Gamepad2 },
    { label: l("Total link file", "Total file links"), value: files, icon: FileText },
    { label: "Total downloads", value: totalDownloads, icon: Download },
    { label: "Published", value: published, icon: Globe },
    { label: "Draft", value: drafts, icon: EyeOff },
    { label: "Featured", value: featured, icon: Sparkles },
  ];

  const list = (title: string, rows: Row[], metric: (r: Row) => string) => (
    <section className="gradient-border rounded-2xl p-5">
      <h2 className="mb-3 text-sm font-bold">{title}</h2>
      {rows.length === 0 ? <p className="py-4 text-center text-sm text-muted">{l("Belum ada data", "No data yet")}</p> : (
        <ul className="space-y-1">
          {rows.map((r) => {
            const n = loc(locale, r.name_id, r.name_en);
            return (
              <li key={r.id}>
                <Link href={`/admin/applications/${r.id}/edit`} className="flex items-center gap-3 rounded-xl p-2 transition-colors hover:bg-surface">
                  <AppIcon url={r.icon_url} name={n} size={36} />
                  <span className="min-w-0 flex-1 truncate text-sm font-medium">{n}</span>
                  <span className="shrink-0 text-xs text-muted">{metric(r)}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
  const fmt = (d: string) => new Date(d).toLocaleDateString(locale === "en" ? "en-US" : "id-ID", { day: "numeric", month: "short" });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold tracking-tight">Dashboard</h1>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {stats.map(({ label, value, icon: Icon }) => (
          <div key={label} className="gradient-border rounded-2xl p-4">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-primary/15 text-primary"><Icon className="h-4 w-4" /></span>
            <p className="mt-3 text-2xl font-extrabold">{value.toLocaleString(locale === "en" ? "en-US" : "id-ID")}</p>
            <p className="text-xs text-muted">{label}</p>
          </div>
        ))}
      </div>

      <section className="gradient-border rounded-2xl p-5">
        <h2 className="mb-4 text-sm font-bold">{l("Download 14 hari terakhir", "Downloads, last 14 days")}</h2>
        <BarChart data={days} />
      </section>

      <div className="grid gap-4 lg:grid-cols-3">
        {list(l("Aplikasi terbaru", "Recent applications"), (recent ?? []) as Row[], (r) => fmt(r.updated_at))}
        {list(l("Baru diperbarui", "Recently updated"), (updated ?? []) as Row[], (r) => fmt(r.updated_at))}
        {list(l("Paling populer", "Most popular"), (popular ?? []) as Row[], (r) => `${r.download_count} dl`)}
      </div>

      <section className="gradient-border rounded-2xl p-5">
        <h2 className="mb-3 text-sm font-bold">{l("Aktivitas admin terbaru", "Recent admin activity")}</h2>
        {(logs ?? []).length === 0 ? <p className="py-4 text-center text-sm text-muted">{l("Belum ada aktivitas", "No activity yet")}</p> : (
          <ul className="divide-y divide-border">
            {(logs ?? []).map((x: { id: string; action: string; entity_type: string; detail: string | null; created_at: string }) => (
              <li key={x.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                <span><b>{x.action}</b> {x.entity_type}{x.detail && <span className="text-muted"> · {x.detail}</span>}</span>
                <span className="text-xs text-muted">{new Date(x.created_at).toLocaleString(locale === "en" ? "en-US" : "id-ID")}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
