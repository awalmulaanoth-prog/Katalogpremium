import { changePassword } from "@/actions/admin";
import { ActionForm, SubmitButton } from "@/components/admin/action-form";
import { Field, inputCls } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { getL } from "@/lib/i18n/server";

export default async function ProfilePage() {
  const { user } = await requireAdmin();
  const { l, locale } = await getL();
  return (
    <div className="max-w-xl space-y-5">
      <h1 className="text-2xl font-extrabold tracking-tight">{l("Profil Admin", "Admin Profile")}</h1>
      <section className="gradient-border rounded-2xl p-5">
        <p className="text-sm text-muted">Email</p>
        <p className="font-semibold">{user.email}</p>
        <p className="mt-3 text-sm text-muted">{l("Terakhir login", "Last sign-in")}</p>
        <p className="font-semibold">{user.last_sign_in_at ? new Date(user.last_sign_in_at).toLocaleString(locale === "en" ? "en-US" : "id-ID") : "-"}</p>
      </section>
      <ActionForm action={changePassword} reset className="gradient-border space-y-4 rounded-2xl p-5">
        <h2 className="font-bold">{l("Ganti password", "Change password")}</h2>
        <Field label={l("Password baru", "New password")}><input name="password" type="password" minLength={8} required autoComplete="new-password" className={inputCls} /></Field>
        <Field label={l("Konfirmasi password", "Confirm password")}><input name="confirm" type="password" minLength={8} required autoComplete="new-password" className={inputCls} /></Field>
        <SubmitButton>{l("Perbarui password", "Update password")}</SubmitButton>
      </ActionForm>
    </div>
  );
}
