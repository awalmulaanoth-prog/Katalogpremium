import Link from "next/link";
import { CategoryIcon } from "@/components/category-icon";
import { AppCard } from "@/components/site/app-card";
import { AppGrid } from "@/components/site/app-grid";
import { Hero } from "@/components/site/hero";
import { SearchBox } from "@/components/site/search-box";
import { Section } from "@/components/site/section";
import { EmptyState } from "@/components/ui";
import { getHomeData } from "@/lib/data";
import { getDict } from "@/lib/i18n/server";
import { loc, type AppListItem } from "@/lib/types";

export default async function HomePage() {
  const [{ locale, dict }, data] = await Promise.all([getDict(), getHomeData()]);
  const none = !data.latest.length;

  const block = (title: string, items: AppListItem[], href: string) =>
    items.length > 0 && (
      <Section title={title} href={href} viewAll={dict.sections.viewAll}>
        <AppGrid>{items.map((a) => <AppCard key={a.id} app={a} />)}</AppGrid>
      </Section>
    );

  return (
    <>
      <Hero />

      <section className="mx-auto -mt-2 max-w-2xl px-4 sm:px-6" data-reveal>
        <SearchBox />
      </section>

      {data.categories.length > 0 && (
        <Section title={dict.sections.categories}>
          <div data-reveal data-stagger className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {data.categories.map((c) => (
              <Link
                key={c.id} href={`/catalog?category=${c.slug}`}
                className="gradient-border group flex flex-col gap-3 rounded-2xl p-4 shadow-card transition-all duration-300 hover:-translate-y-1 hover:shadow-glow sm:p-5"
              >
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-primary/15 text-primary transition-colors group-hover:bg-primary group-hover:text-white">
                  <CategoryIcon name={c.icon} className="h-5 w-5" />
                </span>
                <span className="text-sm font-bold sm:text-base">{loc(locale, c.name_id, c.name_en)}</span>
                {(c.description_id || c.description_en) && (
                  <span className="line-clamp-2 hidden text-xs text-muted sm:block">{loc(locale, c.description_id, c.description_en)}</span>
                )}
              </Link>
            ))}
          </div>
        </Section>
      )}

      {block(dict.sections.featured, data.featured, "/catalog")}
      {block(dict.sections.latest, data.latest, "/catalog?sort=newest")}
      {block(dict.sections.popular, data.popular, "/catalog?sort=popular")}
      {block(dict.sections.recommended, data.recommended, "/catalog")}

      {none && (
        <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
          <EmptyState title={dict.sections.none} />
        </div>
      )}
    </>
  );
}
