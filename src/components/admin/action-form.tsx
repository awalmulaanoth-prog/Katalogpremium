"use client";
import { createContext, useContext, useRef, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { buttonCls } from "@/components/ui";
import type { Result } from "@/lib/types";

const PendingCtx = createContext(false);

export function ActionForm({ action, children, className, reset }: {
  action: (fd: FormData) => Promise<Result>; children: React.ReactNode; className?: string; reset?: boolean;
}) {
  const router = useRouter();
  const ref = useRef<HTMLFormElement>(null);
  const [pending, start] = useTransition();

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    start(async () => {
      try {
        const r = await action(fd);
        if (r.ok) {
          toast.success(r.message ?? "Tersimpan");
          if (reset) ref.current?.reset();
          router.refresh();
        } else {
          const first = r.errors ? Object.values(r.errors)[0] : null;
          toast.error([r.message, first].filter(Boolean).join(": ") || "Gagal");
        }
      } catch {
        toast.error("Terjadi kesalahan");
      }
    });
  };

  return (
    <PendingCtx.Provider value={pending}>
      <form ref={ref} onSubmit={onSubmit} className={className}>{children}</form>
    </PendingCtx.Provider>
  );
}

export function SubmitButton({ children, className }: { children: React.ReactNode; className?: string }) {
  const pending = useContext(PendingCtx);
  return (
    <button type="submit" disabled={pending} className={buttonCls("primary", "md", className)}>
      {pending && <Loader2 className="h-4 w-4 animate-spin" />} {children}
    </button>
  );
}
