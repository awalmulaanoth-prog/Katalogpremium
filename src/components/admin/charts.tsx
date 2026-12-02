"use client";
import { motion } from "framer-motion";

export function BarChart({ data }: { data: { label: string; value: number }[] }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div className="flex h-44 items-end gap-1.5 sm:gap-2" role="img" aria-label="chart">
      {data.map((d, i) => (
        <div key={i} className="group flex h-full flex-1 flex-col items-center justify-end gap-1">
          <span className="text-[10px] font-semibold text-muted opacity-0 transition-opacity group-hover:opacity-100">{d.value}</span>
          <motion.div
            initial={{ height: 0 }} animate={{ height: `${Math.max(d.value ? 6 : 2, (d.value / max) * 100)}%` }}
            transition={{ duration: 0.6, delay: i * 0.03, ease: "easeOut" }}
            className={`w-full rounded-t-md ${d.value ? "bg-brand-gradient" : "bg-surface"}`}
          />
          <span className="text-[9px] text-muted sm:text-[10px]">{d.label}</span>
        </div>
      ))}
    </div>
  );
}
