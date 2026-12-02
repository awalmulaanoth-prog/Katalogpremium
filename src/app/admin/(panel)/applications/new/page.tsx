import { ApplicationForm, EMPTY_APP } from "@/components/admin/application-form";
import { requireAdmin } from "@/lib/auth";
import { getL } from "@/lib/i18n/server";

export default async function NewApplicationPage() {
  const { supabase } = await requireAdmin();
  const { l } = await getL();
  const { data: cats } = await supabase.from("categories").select("id,name_id,name_en").order("sort_order");
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-extrabold tracking-tight">{l("Tambah Aplikasi", "Add New Application")}</h1>
      <ApplicationForm initial={EMPTY_APP} categories={cats ?? []} />
    </div>
  );
}
