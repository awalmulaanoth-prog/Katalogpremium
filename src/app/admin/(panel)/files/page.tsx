import { deleteStorageFile } from "@/actions/admin";
import { ConfirmButton } from "@/components/admin/action-buttons";
import { EmptyState } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { BUCKETS } from "@/lib/constants";
import { getL } from "@/lib/i18n/server";
import { formatBytes } from "@/lib/utils";

type Entry = { name: string; id: string | null; created_at?: string; metadata?: { size?: number; mimetype?: string } | null };
type FileRow = { bucket: string; path: string; size: number; mime: string; created: string; url: string };

export default async function FilesPage() {
  const { supabase } = await requireAdmin();
  const { l, locale } = await getL();
  const base = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public`;

  const [{ data: apps }, { data: shots }, { data: settings }] = await Promise.all([
    supabase.from("applications").select("name_id,icon_url"),
    supabase.from("application_screenshots").select("image_path,app:applications(name_id)"),
    supabase.from("website_settings").select("setting_key,setting_value"),
  ]);

  // Peta referensi: "bucket/path" -> nama pemakai
  const refs = new Map<string, string>();
  for (const a of (apps ?? []) as { name_id: string; icon_url: string | null }[]) {
    if (a.icon_url?.startsWith(`${base}/`)) refs.set(decodeURIComponent(a.icon_url.slice(base.length + 1)), `${a.name_id} (icon)`);
  }
  for (const s of (shots ?? []) as unknown as { image_path: string; app: { name_id: string } | null }[]) {
    refs.set(`${BUCKETS.screenshots}/${s.image_path}`, `${s.app?.name_id ?? "?"} (screenshot)`);
  }
  for (const s of (settings ?? []) as { setting_key: string; setting_value: unknown }[]) {
    if (typeof s.setting_value === "string" && s.setting_value.startsWith(`${base}/`)) refs.set(decodeURIComponent(s.setting_value.slice(base.length + 1)), `${l("Pengaturan", "Settings")} (${s.setting_key})`);
  }

  async function listBucket(bucket: string): Promise<FileRow[]> {
    const out: FileRow[] = [];
    const push = (path: string, e: Entry) =>
      out.push({ bucket, path, size: e.metadata?.size ?? 0, mime: e.metadata?.mimetype ?? "-", created: e.created_at ?? "", url: `${base}/${bucket}/${path}` });
    const { data: top } = await supabase.storage.from(bucket).list("", { limit: 1000 });
    for (const e of (top ?? []) as Entry[]) {
      if (e.id) push(e.name, e);
      else {
        const { data: inner } = await supabase.storage.from(bucket).list(e.name, { limit: 1000 });
        for (const i of (inner ?? []) as Entry[]) if (i.id) push(`${e.name}/${i.name}`, i);
      }
    }
    return out;
  }

  const groups = await Promise.all(Object.values(BUCKETS).map(async (b) => ({ bucket: b, files: await listBucket(b) })));
  const total = groups.reduce((n, g) => n + g.files.length, 0);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold tracking-tight">File Manager</h1>
      {total === 0 && <EmptyState title={l("Belum ada file", "No files yet")} hint={l("Gambar yang diunggah akan muncul di sini.", "Uploaded images will appear here.")} />}
      {groups.filter((g) => g.files.length).map((g) => (
        <section key={g.bucket}>
          <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-muted">{g.bucket} ({g.files.length})</h2>
          <ul className="gradient-border divide-y divide-border rounded-2xl">
            {g.files.map((f) => {
              const ref = refs.get(`${f.bucket}/${f.path}`);
              return (
                <li key={f.path} className="flex flex-wrap items-center gap-3 p-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={f.url} alt="" loading="lazy" className="h-14 w-14 shrink-0 rounded-xl border border-border bg-surface object-cover" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{f.path}</p>
                    <p className="text-xs text-muted">{formatBytes(f.size)} · {f.mime}{f.created && ` · ${new Date(f.created).toLocaleDateString(locale === "en" ? "en-US" : "id-ID")}`}</p>
                    <p className={`text-xs ${ref ? "text-accent" : "text-yellow-500"}`}>{ref ?? l("Tidak dipakai", "Unused")}</p>
                  </div>
                  <ConfirmButton
                    disabled={!!ref} titleAttr={ref ? l("File masih dipakai", "File is in use") : undefined}
                    action={deleteStorageFile.bind(null, f.bucket, f.path)}
                    title={l("Hapus file?", "Delete file?")} message={f.path}
                  >{l("Hapus", "Delete")}</ConfirmButton>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
