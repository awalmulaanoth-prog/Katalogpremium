"use client";
import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { setLocale } from "@/actions/locale";
import { useI18n } from "@/lib/i18n/provider";
import { cn } from "@/lib/utils";

export function LangSwitcher() {
  const { locale, dict } = useI18n();
  const router = useRouter();
  const [pending, start] = useTransition();
  const change = (l: "id" | "en") => {
    if (l === locale) return;
    start(async () => {
      await setLocale(l);
      router.refresh();
    });
  };
  return (
    <div role="group" aria-label={dict.nav.language} className={cn("flex h-10 items-center rounded-xl border border-border bg-card/60 p-1 text-xs font-bold", pending && "opacity-60")}>
      {(["id", "en"] as const).map((l) => (
        <button
          key={l} type="button" onClick={() => change(l)} aria-pressed={locale === l}
          className={cn("h-8 rounded-lg px-2.5 uppercase transition-colors", locale === l ? "bg-primary text-white" : "text-muted hover:text-foreground")}
        >
          {l}
        </button>
      ))}
    </div>
  );
}
