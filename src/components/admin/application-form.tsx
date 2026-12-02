"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { saveApplication } from "@/actions/admin";
import { buttonCls, Field, inputCls, selectCls, textareaCls } from "@/components/ui";
import { BUCKETS } from "@/lib/constants";
import { useI18n } from "@/lib/i18n/provider";
import { loc } from "@/lib/types";
import { processImage, randomName, removeObjects, uploadImage } from "@/lib/upload";
import { slugify } from "@/lib/utils";
import { ImagePicker, ScreenshotsPicker, type PickerValue, type ShotItem } from "./image-picker";

export type FileRow = { file_name: string; file_type: string; file_size: string; version: string; download_url: string; is_primary: boolean };
export type AppFormInitial = {
  id?: string; name_id: string; name_en: string; slug: string; category_id: string;
  short_description_id: string; short_description_en: string; description_id: string; description_en: string;
  developer: string; version: string; rating: number; android_requirement: string;
  status: "draft" | "published"; is_featured: boolean; is_recommended: boolean;
  tutorial_url: string; support_url: string; icon_url: string | null; screenshots: string[]; files: FileRow[];
};

export const EMPTY_APP: AppFormInitial = {
  name_id: "", name_en: "", slug: "", category_id: "", short_description_id: "", short_description_en: "",
  description_id: "", description_en: "", developer: "", version: "", rating: 0, android_requirement: "",
  status: "draft", is_featured: false, is_recommended: false, tutorial_url: "", support_url: "",
  icon_url: null, screenshots: [], files: [],
};

const blankFile = (primary: boolean): FileRow => ({ file_name: "", file_type: "APK", file_size: "", version: "", download_url: "", is_primary: primary });

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="gradient-border space-y-4 rounded-2xl p-5">
      <h2 className="text-base font-bold">{title}</h2>
      {children}
    </section>
  );
}

export function ApplicationForm({ initial, categories }: { initial: AppFormInitial; categories: { id: string; name_id: string; name_en: string }[] }) {
  const { l, locale } = useI18n();
  const router = useRouter();
  const editing = !!initial.id;
  const [f, setF] = useState(initial);
  const [slugTouched, setSlugTouched] = useState(editing);
  const [icon, setIcon] = useState<PickerValue>({ url: initial.icon_url, file: null });
  const [shots, setShots] = useState<ShotItem[]>(initial.screenshots.map((p) => ({ key: p, path: p })));
  const [files, setFiles] = useState<FileRow[]>(initial.files);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState<{ text: string; pct: number } | null>(null);

  const set = <K extends keyof AppFormInitial>(k: K, v: AppFormInitial[K]) => setF((p) => ({ ...p, [k]: v }));
  const setName = (k: "name_id" | "name_en", v: string) =>
    setF((p) => {
      const next = { ...p, [k]: v };
      if (!slugTouched) next.slug = slugify(next.name_en || next.name_id);
      return next;
    });
  const setFile = (i: number, patch: Partial<FileRow>) => setFiles((arr) => arr.map((r, k) => (k === i ? { ...r, ...patch } : r)));
  const err = (k: string) => errors[k];

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErrors({});
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(f.slug)) {
      setErrors({ slug: l("Slug hanya huruf kecil, angka, dan tanda hubung", "Slug: lowercase letters, numbers and hyphens only") });
      return void toast.error(l("Slug tidak valid", "Invalid slug"));
    }
    setBusy(true);
    const uploaded: { bucket: string; path: string }[] = [];
    const cleanup = async () => {
      for (const b of [BUCKETS.icons, BUCKETS.screenshots])
        await removeObjects(b, uploaded.filter((u) => u.bucket === b).map((u) => u.path)).catch(() => {});
    };
    try {
      const total = (icon.file ? 1 : 0) + shots.filter((s) => s.file).length + 1;
      let done = 0;
      const tick = (text: string) => setStep({ text, pct: Math.round((done / total) * 100) });

      let icon_url = icon.url;
      if (icon.file) {
        tick(l("Mengunggah icon...", "Uploading icon..."));
        const path = `${f.slug}/icon-${randomName()}`;
        icon_url = await uploadImage(BUCKETS.icons, path, await processImage(icon.file, 512));
        uploaded.push({ bucket: BUCKETS.icons, path });
        done++;
      }
      const paths: string[] = [];
      let n = 0;
      const newCount = shots.filter((s) => s.file).length;
      for (const s of shots) {
        if (s.file) {
          tick(`${l("Mengunggah screenshot", "Uploading screenshot")} ${++n}/${newCount}...`);
          const path = `${f.slug}/${randomName()}`;
          await uploadImage(BUCKETS.screenshots, path, await processImage(s.file, 1280));
          uploaded.push({ bucket: BUCKETS.screenshots, path });
          paths.push(path);
          done++;
        } else paths.push(s.path!);
      }

      tick(l("Menyimpan data...", "Saving data..."));
      const res = await saveApplication({ ...f, rating: Number(f.rating), icon_url, screenshots: paths, files });
      if (!res.ok) {
        await cleanup();
        setErrors(res.errors ?? {});
        return void toast.error(res.message ?? l("Gagal menyimpan", "Failed to save"));
      }
      setStep({ text: l("Selesai", "Done"), pct: 100 });
      toast.success(res.message ?? "OK");
      router.push("/admin/applications");
      router.refresh();
    } catch (ex) {
      await cleanup();
      toast.error((ex as Error).message || l("Terjadi kesalahan", "Something went wrong"));
    } finally {
      setBusy(false);
      setStep(null);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-6">
      <Card title={l("Informasi utama", "Main information")}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={l("Nama (Indonesia)", "Name (Indonesian)")} error={err("name_id")}><input required value={f.name_id} onChange={(e) => setName("name_id", e.target.value)} className={inputCls} /></Field>
          <Field label={l("Nama (Inggris)", "Name (English)")} error={err("name_en")}><input required value={f.name_en} onChange={(e) => setName("name_en", e.target.value)} className={inputCls} /></Field>
          <Field label="Slug" error={err("slug")} hint="/apps/slug-aplikasi">
            <input required value={f.slug} onChange={(e) => { setSlugTouched(true); set("slug", slugify(e.target.value)); }} className={inputCls} />
          </Field>
          <Field label={l("Kategori", "Category")} error={err("category_id")}>
            <select required value={f.category_id} onChange={(e) => set("category_id", e.target.value)} className={selectCls}>
              <option value="">{l("Pilih kategori", "Choose category")}</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{loc(locale, c.name_id, c.name_en)}</option>)}
            </select>
          </Field>
          <Field label="Developer" error={err("developer")}><input value={f.developer} onChange={(e) => set("developer", e.target.value)} className={inputCls} /></Field>
          <Field label={l("Versi", "Version")} error={err("version")}><input value={f.version} onChange={(e) => set("version", e.target.value)} className={inputCls} placeholder="1.0.0" /></Field>
          <Field label="Rating (0-5)" error={err("rating")}><input type="number" step="0.1" min={0} max={5} required value={f.rating} onChange={(e) => set("rating", Number(e.target.value))} className={inputCls} /></Field>
          <Field label={l("Kebutuhan Android", "Android requirement")} error={err("android_requirement")}><input value={f.android_requirement} onChange={(e) => set("android_requirement", e.target.value)} className={inputCls} placeholder="Android 8.0+" /></Field>
        </div>
      </Card>

      <Card title={l("Deskripsi", "Description")}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={l("Deskripsi singkat (ID)", "Short description (ID)")} error={err("short_description_id")}><input value={f.short_description_id} maxLength={200} onChange={(e) => set("short_description_id", e.target.value)} className={inputCls} /></Field>
          <Field label={l("Deskripsi singkat (EN)", "Short description (EN)")} error={err("short_description_en")}><input value={f.short_description_en} maxLength={200} onChange={(e) => set("short_description_en", e.target.value)} className={inputCls} /></Field>
          <Field label={l("Deskripsi lengkap (ID)", "Full description (ID)")} error={err("description_id")}><textarea value={f.description_id} onChange={(e) => set("description_id", e.target.value)} className={textareaCls} rows={6} /></Field>
          <Field label={l("Deskripsi lengkap (EN)", "Full description (EN)")} error={err("description_en")}><textarea value={f.description_en} onChange={(e) => set("description_en", e.target.value)} className={textareaCls} rows={6} /></Field>
        </div>
      </Card>

      <Card title={l("Gambar", "Images")}>
        <ImagePicker label="Icon" kind="icon" value={icon} onChange={setIcon} hint={l("PNG/JPG/WebP, otomatis diubah ke WebP 512px", "PNG/JPG/WebP, auto-converted to 512px WebP")} />
        <div>
          <p className="mb-1.5 text-sm font-medium">Screenshot</p>
          <ScreenshotsPicker items={shots} onChange={setShots} />
        </div>
      </Card>

      <Card title={l("Link download", "Download links")}>
        {err("files") && <p className="text-xs text-destructive">{l("Tambahkan minimal satu link untuk dipublikasikan", "Add at least one link to publish")}</p>}
        <div className="space-y-4">
          {files.map((r, i) => (
            <div key={i} className="space-y-3 rounded-xl border border-border bg-surface/50 p-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label={l("Nama / label file", "File name / label")} error={err(`files.${i}.file_name`)}><input value={r.file_name} onChange={(e) => setFile(i, { file_name: e.target.value })} className={inputCls} placeholder="App-v1.0.apk" /></Field>
                <Field label="URL download" error={err(`files.${i}.download_url`)}><input value={r.download_url} onChange={(e) => setFile(i, { download_url: e.target.value })} className={inputCls} placeholder="https://..." inputMode="url" /></Field>
                <Field label={l("Versi file", "File version")}><input value={r.version} onChange={(e) => setFile(i, { version: e.target.value })} className={inputCls} /></Field>
                <div className="grid grid-cols-2 gap-3">
                  <Field label={l("Ukuran", "Size")}><input value={r.file_size} onChange={(e) => setFile(i, { file_size: e.target.value })} className={inputCls} placeholder="85 MB" /></Field>
                  <Field label={l("Format", "Format")}><input value={r.file_type} onChange={(e) => setFile(i, { file_type: e.target.value })} className={inputCls} placeholder="APK" /></Field>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 text-sm"><input type="radio" name="primary" checked={r.is_primary} onChange={() => setFiles((a) => a.map((x, k) => ({ ...x, is_primary: k === i })))} /> {l("File utama", "Primary file")}</label>
                <button type="button" onClick={() => setFiles((a) => { const n = a.filter((_, k) => k !== i); if (n.length && !n.some((x) => x.is_primary)) n[0].is_primary = true; return n; })} className={buttonCls("danger", "sm")}><Trash2 className="h-4 w-4" /> {l("Hapus", "Remove")}</button>
              </div>
            </div>
          ))}
        </div>
        <button type="button" onClick={() => setFiles((a) => [...a, blankFile(a.length === 0)])} className={buttonCls("ghost", "sm")}><Plus className="h-4 w-4" /> {l("Tambah link / varian", "Add link / variant")}</button>
        <div className="grid gap-4 border-t border-border pt-4 sm:grid-cols-2">
          <Field label={l("URL tutorial (opsional)", "Tutorial URL (optional)")} error={err("tutorial_url")} hint={l("Kosong = pakai pengaturan global", "Empty = use global setting")}><input value={f.tutorial_url} onChange={(e) => set("tutorial_url", e.target.value)} className={inputCls} inputMode="url" /></Field>
          <Field label={l("URL support (opsional)", "Support URL (optional)")} error={err("support_url")} hint={l("Kosong = pakai pengaturan global", "Empty = use global setting")}><input value={f.support_url} onChange={(e) => set("support_url", e.target.value)} className={inputCls} inputMode="url" /></Field>
        </div>
      </Card>

      <Card title={l("Publikasi", "Publishing")}>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Status">
            <select value={f.status} onChange={(e) => set("status", e.target.value as "draft" | "published")} className={selectCls}>
              <option value="draft">Draft</option><option value="published">Published</option>
            </select>
          </Field>
          <label className="flex items-center gap-2 self-end pb-3 text-sm"><input type="checkbox" checked={f.is_featured} onChange={(e) => set("is_featured", e.target.checked)} /> Featured</label>
          <label className="flex items-center gap-2 self-end pb-3 text-sm"><input type="checkbox" checked={f.is_recommended} onChange={(e) => set("is_recommended", e.target.checked)} /> Recommended</label>
        </div>
      </Card>

      {step && (
        <div className="gradient-border rounded-2xl p-4" role="status">
          <p className="mb-2 text-sm font-medium">{step.text}</p>
          <div className="h-2 overflow-hidden rounded-full bg-surface"><div className="h-full rounded-full bg-brand-gradient transition-all duration-300" style={{ width: `${step.pct}%` }} /></div>
        </div>
      )}

      <div className="sticky bottom-0 -mx-4 flex justify-end gap-3 border-t border-border bg-background/90 px-4 py-3 backdrop-blur sm:mx-0 sm:rounded-2xl sm:border">
        <button type="button" disabled={busy} onClick={() => router.push("/admin/applications")} className={buttonCls("ghost", "md")}>{l("Batal", "Cancel")}</button>
        <button type="submit" disabled={busy} className={buttonCls("primary", "md")}>
          {busy && <Loader2 className="h-4 w-4 animate-spin" />} {editing ? l("Simpan perubahan", "Save changes") : l("Tambah aplikasi", "Add application")}
        </button>
      </div>
    </form>
  );
}
