import { AdminShell, type LogItem } from "@/components/admin/shell";
import { requireAdmin } from "@/lib/auth";
import { getSettings, siteName } from "@/lib/settings";

export const metadata = { title: "Admin", robots: { index: false, follow: false } };

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const { supabase, user } = await requireAdmin();
  const [s, { data: logs }] = await Promise.all([
    getSettings(),
    supabase.from("admin_activity_logs").select("id,action,entity_type,detail,created_at").order("created_at", { ascending: false }).limit(8),
  ]);
  return (
    <AdminShell email={user.email ?? "admin"} siteName={siteName(s)} logs={(logs ?? []) as LogItem[]}>
      {children}
    </AdminShell>
  );
}
