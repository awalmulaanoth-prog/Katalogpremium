"use client";
import { buttonCls } from "@/components/ui";
import { useI18n } from "@/lib/i18n/provider";

export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  const { dict } = useI18n();
  return (
    <div className="grid min-h-dvh place-items-center px-4 text-center">
      <div>
        <p className="text-xl font-bold">{dict.common.error}</p>
        <button type="button" onClick={reset} className={buttonCls("primary", "md", "mt-5")}>{dict.common.retry}</button>
      </div>
    </div>
  );
}
