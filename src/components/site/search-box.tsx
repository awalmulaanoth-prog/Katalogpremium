"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, Search, X } from "lucide-react";
import { AppIcon } from "@/components/app-icon";
import { useI18n } from "@/lib/i18n/provider";
import { loc, type AppListItem } from "@/lib/types";
import { cn } from "@/lib/utils";

export function SearchBox({ autoFocus, onDone, className }: { autoFocus?: boolean; onDone?: () => void; className?: string }) {
  const { locale, dict } = useI18n();
  const router = useRouter();
  const [q, setQ] = useState("");
  const [items, setItems] = useState<AppListItem[] | null>(null);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) { setItems(null); setLoading(false); return; }
    setLoading(true);
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const r = await fetch(`/api/search?q=${encodeURIComponent(term)}`, { signal: ctrl.signal });
        const j = await r.json();
        setItems(j.items ?? []);
      } catch (e) {
        if ((e as Error).name !== "AbortError") setItems([]);
      } finally {
        if (!ctrl.signal.aborted) setLoading(false);
      }
    }, 300);
    return () => { clearTimeout(t); ctrl.abort(); };
  }, [q]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const term = q.trim();
    if (!term) return;
    router.push(`/catalog?q=${encodeURIComponent(term)}`);
    onDone?.();
  };

  return (
    <div className={cn("relative w-full", className)}>
      <form onSubmit={submit} role="search" className="gradient-border flex h-14 items-center gap-3 rounded-2xl px-4 shadow-card">
        <Search className="h-5 w-5 shrink-0 text-muted" aria-hidden />
        <input
          ref={inputRef} autoFocus={autoFocus} value={q} onChange={(e) => setQ(e.target.value)}
          placeholder={dict.search.placeholder} aria-label={dict.search.placeholder}
          className="h-full min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted/70 focus-visible:ring-0 focus-visible:ring-offset-0"
        />
        {loading && <Loader2 className="h-4 w-4 animate-spin text-muted" aria-label={dict.search.loading} />}
        {q && (
          <button type="button" aria-label={dict.search.clear} onClick={() => { setQ(""); inputRef.current?.focus(); }}
            className="grid h-8 w-8 place-items-center rounded-lg text-muted hover:bg-surface hover:text-foreground">
            <X className="h-4 w-4" />
          </button>
        )}
      </form>

      {items && !loading && (
        <div className="glass absolute left-0 right-0 top-full z-30 mt-2 overflow-hidden rounded-2xl shadow-card">
          {items.length === 0 ? (
            <p className="px-4 py-5 text-center text-sm text-muted">{dict.search.empty} “{q.trim()}”</p>
          ) : (
            <>
              <ul>
                {items.map((a) => {
                  const name = loc(locale, a.name_id, a.name_en);
                  return (
                    <li key={a.id}>
                      <Link href={`/apps/${a.slug}`} onClick={onDone} className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-primary/10">
                        <AppIcon url={a.icon_url} name={name} size={40} />
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-semibold">{name}</span>
                          {a.category && <span className="block truncate text-xs text-muted">{loc(locale, a.category.name_id, a.category.name_en)}</span>}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
              <p className="border-t border-border px-4 py-2 text-xs text-muted">{dict.search.hint}</p>
            </>
          )}
        </div>
      )}
    </div>
  );
}
