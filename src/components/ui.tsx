import { cn } from "@/lib/utils";

const base =
  "inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-all duration-200 disabled:opacity-50 disabled:pointer-events-none whitespace-nowrap";
const variants = {
  primary: "bg-brand-gradient text-white shadow-glow hover:brightness-110 hover:-translate-y-0.5",
  ghost: "border border-border bg-card/60 text-foreground hover:bg-card hover:border-primary/50",
  danger: "bg-destructive/15 text-destructive hover:bg-destructive/25",
  subtle: "bg-surface text-foreground hover:bg-primary/15",
};
const sizes = { sm: "h-9 px-3 text-sm", md: "h-11 px-5 text-sm", lg: "h-14 px-8 text-base" };

export function buttonCls(variant: keyof typeof variants = "primary", size: keyof typeof sizes = "md", extra?: string) {
  return cn(base, variants[variant], sizes[size], extra);
}

export const inputCls =
  "w-full h-11 rounded-xl border border-border bg-surface px-4 text-sm text-foreground placeholder:text-muted/70 transition-colors focus:border-primary/60 disabled:opacity-60";
export const textareaCls = cn(inputCls, "h-auto min-h-28 py-3 resize-y");
export const selectCls = cn(inputCls, "pr-8 appearance-none bg-no-repeat cursor-pointer");
export const labelCls = "mb-1.5 block text-sm font-medium text-foreground";

export function Field({ label, error, hint, children, className }: {
  label: string; error?: string; hint?: string; children: React.ReactNode; className?: string;
}) {
  return (
    <div className={className}>
      <label className={labelCls}>{label}</label>
      {children}
      {hint && !error && <p className="mt-1 text-xs text-muted">{hint}</p>}
      {error && <p className="mt-1 text-xs text-destructive">{error}</p>}
    </div>
  );
}

export function EmptyState({ title, hint, children }: { title: string; hint?: string; children?: React.ReactNode }) {
  return (
    <div className="gradient-border rounded-2xl px-6 py-14 text-center">
      <p className="text-lg font-semibold">{title}</p>
      {hint && <p className="mx-auto mt-1 max-w-md text-sm text-muted">{hint}</p>}
      {children && <div className="mt-5 flex justify-center">{children}</div>}
    </div>
  );
}
