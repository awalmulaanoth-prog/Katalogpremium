"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Search, X } from "lucide-react";
import { inputCls, selectCls } from "@/components/ui";
import { useI18n } from "@/lib/i18n/provider";
import { loc } from "@/lib/types";

type Cur = { q: string; category: string; rating: string; sort: string };

export function CatalogFilters({ categories, current }: { categories: { slug: string; name_id: string; name_en: string }[]; current: Cur }) {
  const { locale, dict } = useI18n();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [q, setQ] = useState(current.q);
  const first = useRef(true);

  const go = (next: Partial<Cur>) => {
    const m = { ...current, q, ...next };
    const u = new URLSearchParams();
    if (m.q.trim()) u.set("q", m.q.trim());
    if (m.category) u.set("category", m.category);
    if (m.rating) u.set("rating", m.rating);
    if (m.sort && m.sort !== "newest") u.set("sort", m.sort);
    start(() => router.push(`/catalog${u.toString() ? `?${u}` : ""}`));
  };

  useEffect(() => {
    if (first.current) { first.current = false; return; }
    const t = setTimeout(() => go({ q }), 400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  useEffect(() => setQ(current.q), [current.q]);

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_200px_170px_190px]">
      <div className="relative sm:col-span-2 lg:col-span-1">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={dict.catalog.searchPlaceholder} aria-label={dict.catalog.searchPlaceholder} className={`${inputCls} pl-11 pr-10`} />
        <span className="absolute right-3 top-1/2 -translate-y-1/2">
          {pending ? <Loader2 className="h-4 w-4 animate-spin text-muted" /> : q ? (
            <button type="button" aria-label={dict.search.clear} onClick={() => setQ("")} className="text-muted hover:text-foreground"><X className="h-4 w-4" /></button>
          ) : null}
        </span>
      </div>
      <select aria-label={dict.footer.categories} value={current.category} onChange={(e) => go({ category: e.target.value })} className={selectCls}>
        <option value="">{dict.catalog.allCategories}</option>
        {categories.map((c) => <option key={c.slug} value={c.slug}>{loc(locale, c.name_id, c.name_en)}</option>)}
      </select>
      <select aria-label={dict.catalog.ratingFrom} value={current.rating} onChange={(e) => go({ rating: e.target.value })} className={selectCls}>
        <option value="">{dict.catalog.anyRating}</option>
        {[4, 3, 2].map((r) => <option key={r} value={r}>{dict.catalog.ratingFrom} {r}+</option>)}
      </select>
      <select aria-label={dict.catalog.sort} value={current.sort} onChange={(e) => go({ sort: e.target.value })} className={selectCls}>
        <option value="newest">{dict.catalog.newest}</option>
        <option value="popular">{dict.catalog.popular}</option>
        <option value="rating">{dict.catalog.rating}</option>
        <option value="az">{dict.catalog.az}</option>
      </select>
    </div>
  );
}
