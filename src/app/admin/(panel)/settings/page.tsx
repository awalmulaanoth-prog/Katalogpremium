import { SettingsForm } from "@/components/admin/settings-form";
import { requireAdmin } from "@/lib/auth";
import { getL } from "@/lib/i18n/server";
import { getSettings } from "@/lib/settings";

export default async function SettingsPage() {
  await requireAdmin();
  const { l } = await getL();
  const s = await getSettings();
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-extrabold tracking-tight">{l("Pengaturan Website", "Website Settings")}</h1>
      <SettingsForm s={s} />
    </div>
  );
}
