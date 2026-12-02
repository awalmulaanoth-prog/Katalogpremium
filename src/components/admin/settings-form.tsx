"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { saveSettings } from "@/actions/admin";
import { buttonCls, Field, inputCls, selectCls, textareaCls } from "@/components/ui";
import { BUCKETS } from "@/lib/constants";
import type { Settings } from "@/lib/settings";
import { useI18n } from "@/lib/i18n/provider";
import { processImage, randomName, removeObjects, uploadImage } from "@/lib/upload";
import { ImagePicker, type PickerValue } from "./image-picker";

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return <section className="gradient-border space-y-4 rounded-2xl p-5"><h2 className="text-base font-bold">{title}</h2>{children}</section>;
}

export function SettingsForm({ s }: { s: Settings }) {
  const { l } = useI18n();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [logo, setLogo] = useState<PickerValue>({ url: s.logo_url || null, file: null });
  const [fav, setFav] = useState<PickerValue>({ url: s.favicon_url || null, file: null });
  const [og, setOg] = useState<PickerValue>({ url: s.og_image_url || null, file: null });
  const v = (k: string) => s[k] ?? "";

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setBusy(true);
    const uploaded: string[] = [];
    try {
      const resolve = async (p: PickerValue, key: string, max: number, mime: "image/webp" | "image/png") => {
        let url = p.url ?? "";
        if (p.file) {
          const path = `${key}-${randomName(mime === "image/png" ? "png" : "webp")}`;
          url = await uploadImage(BUCKETS.assets, path, await processImage(p.file, max, mime));
          uploaded.push(path);
        }
        fd.set(key, url);
      };
      await resolve(logo, "logo_url", 256, "image/webp");
      await resolve(fav, "favicon_url", 64, "image/png");
      await resolve(og, "og_image_url", 1200, "image/webp");
      const res = await saveSettings(fd);
      if (!res.ok) {
        await removeObjects(BUCKETS.assets, uploaded).catch(() => {});
        const first = res.errors ? Object.values(res.errors)[0] : "";
        return void toast.error([res.message, first].filter(Boolean).join(": "));
      }
      toast.success(res.message ?? "OK");
      router.refresh();
    } catch (ex) {
      await removeObjects(BUCKETS.assets, uploaded).catch(() => {});
      toast.error((ex as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const t = (k: string, label: string, extra?: React.InputHTMLAttributes<HTMLInputElement>) => (
    <Field label={label}><input name={k} defaultValue={v(k)} className={inputCls} {...extra} /></Field>
  );

  return (
    <form onSubmit={submit} className="space-y-6">
      <Card title={l("Umum", "General")}>
        <div className="grid gap-4 sm:grid-cols-2">
          {t("site_name", l("Nama website", "Website name"), { required: true })}
          <Field label={l("Deskripsi website", "Website description")}><input name="site_description" defaultValue={v("site_description")} className={inputCls} /></Field>
          <Field label={l("Bahasa default", "Default language")}>
            <select name="default_language" defaultValue={v("default_language") || "id"} className={selectCls}><option value="id">Indonesia</option><option value="en">English</option></select>
          </Field>
          <Field label={l("Tema default", "Default theme")}>
            <select name="default_theme" defaultValue={v("default_theme") || "dark"} className={selectCls}><option value="dark">Dark</option><option value="light">Light</option></select>
          </Field>
        </div>
        <div className="grid gap-6 sm:grid-cols-2">
          <ImagePicker label="Logo" kind="asset" value={logo} onChange={setLogo} />
          <ImagePicker label="Favicon" kind="asset" value={fav} onChange={setFav} hint={l("Disarankan persegi", "Square recommended")} />
        </div>
      </Card>

      <Card title={l("Link global", "Global links")}>
        <div className="grid gap-4 sm:grid-cols-2">
          {t("tutorial_url", l("URL Tutorial Download", "Download Tutorial URL"), { inputMode: "url", placeholder: "https://" })}
          {t("support_url", l("URL Support Service", "Support Service URL"), { inputMode: "url", placeholder: "https://" })}
          {t("social_telegram", "Telegram", { inputMode: "url", placeholder: "https://t.me/..." })}
          {t("social_whatsapp", "WhatsApp", { inputMode: "url", placeholder: "https://wa.me/..." })}
          {t("social_instagram", "Instagram", { inputMode: "url", placeholder: "https://instagram.com/..." })}
          {t("social_youtube", "YouTube", { inputMode: "url", placeholder: "https://youtube.com/..." })}
        </div>
      </Card>

      <Card title="SEO">
        <div className="grid gap-4 sm:grid-cols-2">
          {t("seo_title", l("Judul website (SEO)", "Website title (SEO)"))}
          {t("site_url", "Site URL", { inputMode: "url", placeholder: "https://domain-kamu.com" })}
          <Field label="Meta description" className="sm:col-span-2"><textarea name="seo_description" defaultValue={v("seo_description")} rows={3} className={textareaCls} /></Field>
          <Field label={l("Keywords (pisahkan koma)", "Keywords (comma separated)")} className="sm:col-span-2"><input name="seo_keywords" defaultValue={v("seo_keywords")} className={inputCls} /></Field>
        </div>
        <ImagePicker label="Open Graph image" kind="asset" value={og} onChange={setOg} hint={l("Disarankan 1200x630", "1200x630 recommended")} />
      </Card>

      <Card title="Footer">
        <Field label={l("Deskripsi footer", "Footer description")}><input name="footer_description" defaultValue={v("footer_description")} className={inputCls} /></Field>
        <Field label="Copyright"><input name="copyright_text" defaultValue={v("copyright_text")} className={inputCls} /></Field>
        <Field label={l("Link footer (satu per baris: Label|https://url)", "Footer links (one per line: Label|https://url)")}>
          <textarea name="footer_links" defaultValue={v("footer_links")} rows={4} className={textareaCls} />
        </Field>
      </Card>

      <div className="flex justify-end">
        <button type="submit" disabled={busy} className={buttonCls("primary", "md")}>{busy && <Loader2 className="h-4 w-4 animate-spin" />} {l("Simpan pengaturan", "Save settings")}</button>
      </div>
    </form>
  );
}
