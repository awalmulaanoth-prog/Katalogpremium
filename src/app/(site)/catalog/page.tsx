import Link from "next/link";
import { AppCard } from "@/components/site/app-card";
import { AppGrid } from "@/components/site/app-grid";
import { CatalogFilters } from "@/components/site/catalog-filters";
import { buttonCls, EmptyState } from "@/components/ui";
import { getCategories, listApps, PAGE_SIZE, type Sort } from "@/lib/data";
import { getDict } from "@/lib/i18n/server";

export const metadata = { title: "Katalog" };

type SP = { q?: string; category?: string; rating?: string; sort?: string; page?: string };
const SORTS: Sort[] = ["newest", "popular", "rating", "az"];

export default async function CatalogPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const sort = (SORTS as string[]).includes(sp.sort ?? "") ? (sp.sort as Sort) : "newest";
  const page = Math.max(1, parseInt(sp.page ?? "1", 10) || 1);
  const rating = Math.min(5, Math.max(0, Number(sp.rating) || 0));

  const [{ dict }, categories, { items, total }] = await Promise.all([
    getDict(),
    getCategories(),
    listApps({ q: sp.q, category: sp.category, rating, sort, page }),
  ]);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const href = (p: number) => {
    const u = new URLSearchParams();
    if (sp.q) u.set("q", sp.q);
    if (sp.category) u.set("category", sp.category);
    if (rating) u.set("rating", String(rating));
    if (sort !== "newest") u.set("sort", sort);
    if (p > 1) u.set("page", String(p));
    const qs = u.toString();
    return `/catalog${qs ? `?${qs}` : ""}`;
  };

  return (
    <div className="mx-auto max-w-7xl px-4 pb-10 pt-28 sm:px-6">
      <header className="mb-8">
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{dict.catalog.title}</h1>
        <p className="mt-2 text-muted">{dict.catalog.subtitle}</p>
      </header>

      <CatalogFilters
        categories={categories.map((c) => ({ slug: c.slug, name_id: c.name_id, name_en: c.name_en }))}
        current={{ q: sp.q ?? "", category: sp.category ?? "", rating: rating ? String(rating) : "", sort }}
      />

      <p className="mb-4 mt-6 text-sm text-muted">{total} {dict.catalog.results}</p>

      {items.length === 0 ? (
        <EmptyState title={dict.catalog.emptyTitle} hint={dict.catalog.emptyHint}>
          <Link href="/catalog" className={buttonCls("ghost")}>{dict.catalog.reset}</Link>
        </EmptyState>
      ) : (
        <AppGrid scroll={false}>{items.map((a) => <AppCard key={a.id} app={a} />)}</AppGrid>
      )}

      {pages > 1 && (
        <nav className="mt-10 flex items-center justify-center gap-3" aria-label="Pagination">
          {page > 1 ? <Link href={href(page - 1)} className={buttonCls("ghost", "sm")}>{dict.catalog.prev}</Link> : <span />}
          <span className="text-sm text-muted">{dict.catalog.page} {page} / {pages}</span>
          {page < pages ? <Link href={href(page + 1)} className={buttonCls("ghost", "sm")}>{dict.catalog.next}</Link> : <span />}
        </nav>
      )}
    </div>
  );
}
