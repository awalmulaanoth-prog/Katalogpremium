import { ChevronDown } from "lucide-react";
import { deleteCategory, saveCategory } from "@/actions/admin";
import { ActionForm, SubmitButton } from "@/components/admin/action-form";
import { ConfirmButton } from "@/components/admin/action-buttons";
import { CATEGORY_ICONS, CategoryIcon } from "@/components/category-icon";
import { Field, inputCls, selectCls } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { getL } from "@/lib/i18n/server";
import type { Category } from "@/lib/types";
import { loc } from "@/lib/types";

function Fields({ c, l }: { c?: Category; l: (a: string, b: string) => string }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {c && <input type="hidden" name="id" value={c.id} />}
      <Field label={l("Nama (Indonesia)", "Name (Indonesian)")}><input name="name_id" required defaultValue={c?.name_id} className={inputCls} /></Field>
      <Field label={l("Nama (Inggris)", "Name (English)")}><input name="name_en" required defaultValue={c?.name_en} className={inputCls} /></Field>
      <Field label="Slug"><input name="slug" required pattern="[a-z0-9]+(-[a-z0-9]+)*" defaultValue={c?.slug} className={inputCls} placeholder="contoh-slug" /></Field>
      <Field label={l("Ikon", "Icon")}>
        <select name="icon" defaultValue={c?.icon ?? "package"} className={selectCls}>{Object.keys(CATEGORY_ICONS).map((k) => <option key={k} value={k}>{k}</option>)}</select>
      </Field>
      <Field label={l("Deskripsi (ID)", "Description (ID)")}><input name="description_id" defaultValue={c?.description_id ?? ""} className={inputCls} /></Field>
      <Field label={l("Deskripsi (EN)", "Description (EN)")}><input name="description_en" defaultValue={c?.description_en ?? ""} className={inputCls} /></Field>
      <Field label={l("Urutan", "Order")}><input name="sort_order" type="number" min={0} defaultValue={c?.sort_order ?? 0} className={inputCls} /></Field>
      <label className="flex items-center gap-2 self-end pb-3 text-sm"><input type="checkbox" name="is_active" defaultChecked={c?.is_active ?? true} /> {l("Aktif", "Active")}</label>
    </div>
  );
}

export default async function CategoriesPage() {
  const { supabase } = await requireAdmin();
  const { l, locale } = await getL();
  const { data } = await supabase.from("categories").select("*").order("sort_order");
  const cats = (data ?? []) as Category[];

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-extrabold tracking-tight">{l("Kategori", "Categories")}</h1>

      <details className="gradient-border group rounded-2xl p-5">
        <summary className="flex cursor-pointer list-none items-center justify-between font-bold">{l("Tambah kategori", "New category")}<ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" /></summary>
        <ActionForm action={saveCategory} reset className="mt-4 space-y-4"><Fields l={l} /><SubmitButton>{l("Tambah", "Add")}</SubmitButton></ActionForm>
      </details>

      <ul className="space-y-3">
        {cats.map((c) => (
          <li key={c.id}>
            <details className="gradient-border group rounded-2xl p-4">
              <summary className="flex cursor-pointer list-none items-center gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-primary/15 text-primary"><CategoryIcon name={c.icon} className="h-5 w-5" /></span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{loc(locale, c.name_id, c.name_en)}</span>
                  <span className="block truncate text-xs text-muted">/{c.slug} · #{c.sort_order}</span>
                </span>
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${c.is_active ? "bg-success/15 text-success" : "bg-surface text-muted"}`}>{c.is_active ? l("Aktif", "Active") : l("Nonaktif", "Inactive")}</span>
                <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" />
              </summary>
              <div className="mt-4 space-y-4 border-t border-border pt-4">
                <ActionForm action={saveCategory} className="space-y-4"><Fields c={c} l={l} /><SubmitButton>{l("Simpan", "Save")}</SubmitButton></ActionForm>
                <ConfirmButton action={deleteCategory.bind(null, c.id)} title={l("Hapus kategori?", "Delete category?")} message={l("Aplikasi di kategori ini tidak ikut terhapus, tetapi akan tanpa kategori.", "Apps in this category are kept but will have no category.")}>{l("Hapus kategori", "Delete category")}</ConfirmButton>
              </div>
            </details>
          </li>
        ))}
      </ul>
    </div>
  );
}
