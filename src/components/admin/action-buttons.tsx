"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { buttonCls } from "@/components/ui";
import { useI18n } from "@/lib/i18n/provider";
import type { Result } from "@/lib/types";

type Act = () => Promise<Result>;

function useRun(action: Act, after?: () => void) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const run = () =>
    start(async () => {
      try {
        const r = await action();
        r.ok ? toast.success(r.message ?? "OK") : toast.error(r.message ?? "Gagal");
        if (r.ok) { after?.(); router.refresh(); }
      } catch {
        toast.error("Terjadi kesalahan");
      }
    });
  return { pending, run };
}

export function ActionButton({ action, children, variant = "subtle", disabled, title }: {
  action: Act; children: React.ReactNode; variant?: "subtle" | "ghost" | "danger"; disabled?: boolean; title?: string;
}) {
  const { pending, run } = useRun(action);
  return (
    <button type="button" onClick={run} disabled={pending || disabled} title={title} className={buttonCls(variant, "sm")}>
      {pending && <Loader2 className="h-3.5 w-3.5 animate-spin" />} {children}
    </button>
  );
}

export function ConfirmButton({ action, children, title, message, disabled, titleAttr }: {
  action: Act; children: React.ReactNode; title: string; message: string; disabled?: boolean; titleAttr?: string;
}) {
  const { l } = useI18n();
  const [open, setOpen] = useState(false);
  const { pending, run } = useRun(action, () => setOpen(false));
  return (
    <>
      <button type="button" disabled={disabled} title={titleAttr} onClick={() => setOpen(true)} className={buttonCls("danger", "sm")}>{children}</button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[70] grid place-items-center bg-black/60 p-4 backdrop-blur-sm" onClick={() => !pending && setOpen(false)}
          >
            <motion.div
              role="alertdialog" aria-modal initial={{ scale: 0.95, y: 12 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 12 }}
              className="gradient-border w-full max-w-sm rounded-2xl p-6 shadow-card" onClick={(e) => e.stopPropagation()}
            >
              <h3 className="text-lg font-bold">{title}</h3>
              <p className="mt-2 text-sm text-muted">{message}</p>
              <div className="mt-6 flex justify-end gap-2">
                <button type="button" disabled={pending} onClick={() => setOpen(false)} className={buttonCls("ghost", "md")}>{l("Batal", "Cancel")}</button>
                <button type="button" disabled={pending} onClick={run} className={buttonCls("danger", "md", "!bg-destructive !text-white")}>
                  {pending && <Loader2 className="h-4 w-4 animate-spin" />} {l("Ya, hapus", "Yes, delete")}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
