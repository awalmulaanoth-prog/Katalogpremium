"use client";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { Star } from "lucide-react";
import { AppIcon } from "@/components/app-icon";
import { useI18n } from "@/lib/i18n/provider";
import { loc, type AppListItem } from "@/lib/types";

export function AppCard({ app }: { app: AppListItem }) {
  const { locale, dict } = useI18n();
  const reduce = useReducedMotion();
  const name = loc(locale, app.name_id, app.name_en);
  const desc = loc(locale, app.short_description_id, app.short_description_en);
  const cat = app.category ? loc(locale, app.category.name_id, app.category.name_en) : null;

  return (
    <motion.div whileHover={reduce ? undefined : { y: -6, scale: 1.01 }} transition={{ type: "spring", stiffness: 300, damping: 22 }} className="h-full">
      <Link
        href={`/apps/${app.slug}`}
        className="gradient-border group relative flex h-full flex-col gap-4 rounded-2xl p-5 shadow-card transition-shadow duration-300 hover:shadow-glow"
      >
        {app.is_featured && (
          <span className="absolute right-4 top-4 rounded-full bg-primary/15 px-2.5 py-0.5 text-[11px] font-semibold text-primary">
            {dict.card.featured}
          </span>
        )}
        <div className="flex items-center gap-4">
          <div className="transition-transform duration-300 group-hover:scale-105 group-hover:-rotate-2">
            <AppIcon url={app.icon_url} name={name} size={64} />
          </div>
          <div className="min-w-0">
            <h3 className="truncate text-base font-bold">{name}</h3>
            {cat && <p className="truncate text-xs text-accent">{cat}</p>}
            <div className="mt-1 flex items-center gap-3 text-xs text-muted">
              {app.version && <span>v{app.version}</span>}
              <span className="inline-flex items-center gap-1">
                <Star className="h-3.5 w-3.5 fill-yellow-400 text-yellow-400" aria-hidden />
                {Number(app.rating).toFixed(1)}
              </span>
            </div>
          </div>
        </div>
        <p className="line-clamp-2 min-h-[2.5rem] text-sm text-muted">{desc}</p>
        <span className="mt-auto inline-flex h-9 items-center justify-center rounded-xl bg-surface text-sm font-semibold transition-colors group-hover:bg-primary group-hover:text-white">
          {dict.card.details}
        </span>
      </Link>
    </motion.div>
  );
}
