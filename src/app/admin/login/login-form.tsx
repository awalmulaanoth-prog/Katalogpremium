"use client";
import { useActionState } from "react";
import { Loader2, Lock } from "lucide-react";
import { login } from "@/actions/auth";
import { LangSwitcher } from "@/components/site/lang-switcher";
import { ThemeToggle } from "@/components/site/theme-toggle";
import { buttonCls, Field, inputCls } from "@/components/ui";
import { useI18n } from "@/lib/i18n/provider";
import type { Result } from "@/lib/types";

export function LoginForm({ forbidden }: { forbidden: boolean }) {
  const { l } = useI18n();
  const [state, action, pending] = useActionState<Result | null, FormData>(login, null);
  const message = state && !state.ok ? state.message : forbidden ? l("Akun ini bukan administrator", "This account is not an administrator") : null;

  return (
    <div className="relative grid min-h-dvh place-items-center overflow-hidden px-4">
      <div aria-hidden className="pointer-events-none absolute -top-40 left-1/2 h-[30rem] w-[30rem] -translate-x-1/2 rounded-full bg-primary/25 blur-[120px]" />
      <div className="absolute right-4 top-4 flex gap-2"><LangSwitcher /><ThemeToggle /></div>
      <form action={action} className="gradient-border glass relative w-full max-w-sm space-y-5 rounded-3xl p-7 shadow-card">
        <div className="text-center">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-brand-gradient text-white shadow-glow"><Lock className="h-5 w-5" /></span>
          <h1 className="mt-4 text-xl font-extrabold">Admin Login</h1>
        </div>
        {message && <p role="alert" className="rounded-xl bg-destructive/15 px-3 py-2 text-sm text-destructive">{message}</p>}
        <Field label="Email"><input name="email" type="email" required autoComplete="email" className={inputCls} /></Field>
        <Field label="Password"><input name="password" type="password" required autoComplete="current-password" className={inputCls} /></Field>
        <button type="submit" disabled={pending} className={buttonCls("primary", "lg", "w-full")}>
          {pending && <Loader2 className="h-4 w-4 animate-spin" />} {l("Masuk", "Sign in")}
        </button>
      </form>
    </div>
  );
}
