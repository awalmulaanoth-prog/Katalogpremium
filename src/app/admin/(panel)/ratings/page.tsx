import { Star } from "lucide-react";
import { updateRating } from "@/actions/admin";
import { ActionForm, SubmitButton } from "@/components/admin/action-form";
import { AppIcon } from "@/components/app-icon";
import { EmptyState, inputCls } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { getL } from "@/lib/i18n/server";
import { loc } from "@/lib/types";

export default async function RatingsPage() {
  const { supabase } = await requireAdmin();
  const { l, locale } = await getL();
  const { data } = await supabase.from("applications").select("id,name_id,name_en,icon_url,rating").order("name_id").limit(500);
  const apps = (data ?? []) as { id: string; name_id: string; name_en: string; icon_url: string | null; rating: number }[];

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-extrabold tracking-tight">Ratings</h1>
      {apps.length === 0 ? <EmptyState title={l("Belum ada aplikasi", "No applications yet")} /> : (
        <ul className="gradient-border divide-y divide-border rounded-2xl">
          {apps.map((a) => {
            const n = loc(locale, a.name_id, a.name_en);
            return (
              <li key={a.id}>
                <ActionForm action={updateRating} className="flex flex-wrap items-center gap-3 p-4">
                  <input type="hidden" name="id" value={a.id} />
                  <AppIcon url={a.icon_url} name={n} size={40} />
                  <span className="min-w-0 flex-1 truncate text-sm font-semibold">{n}</span>
                  <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                  <input name="rating" type="number" step="0.1" min={0} max={5} defaultValue={Number(a.rating).toFixed(1)} className={`${inputCls} w-24`} aria-label="Rating" />
                  <SubmitButton>{l("Simpan", "Save")}</SubmitButton>
                </ActionForm>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
