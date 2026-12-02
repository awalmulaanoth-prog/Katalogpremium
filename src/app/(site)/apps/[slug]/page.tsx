import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Download, LifeBuoy, PlayCircle, Star } from "lucide-react";
import { AppIcon } from "@/components/app-icon";
import { AppCard } from "@/components/site/app-card";
import { AppGrid } from "@/components/site/app-grid";
import { buttonCls } from "@/components/ui";
import { BUCKETS } from "@/lib/constants";
import { getApp, getRelated, storageUrl } from "@/lib/data";
import { getDict } from "@/lib/i18n/server";
import { getSettings } from "@/lib/settings";
import { loc } from "@/lib/types";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const [app, { locale }] = await Promise.all([getApp(slug), getDict()]);
  if (!app) return { title: "404" };
  const title = loc(locale, app.name_id, app.name_en);
  const description = loc(locale, app.short_description_id, app.short_description_en) || undefined;
  return {
    title, description,
    robots: app.status === "published" ? undefined : { index: false },
    openGraph: { title, description, images: app.icon_url ? [app.icon_url] : undefined },
  };
}

export default async function AppDetailPage({ params }: Props) {
  const { slug } = await params;
  const [app, { locale, dict }, s] = await Promise.all([getApp(slug), getDict(), getSettings()]);
  if (!app) notFound();

  const related = await getRelated(app);
  const name = loc(locale, app.name_id, app.name_en);
  const desc = loc(locale, app.description_id, app.description_en) || loc(locale, app.short_description_id, app.short_description_en);
  const cat = app.category ? loc(locale, app.category.name_id, app.category.name_en) : null;
  const primary = app.files[0];
  const tutorial = app.tutorial_url || s.tutorial_url;
  const support = app.support_url || s.support_url;
  const date = new Intl.DateTimeFormat(locale === "en" ? "en-US" : "id-ID", { dateStyle: "medium" }).format(new Date(app.updated_at));
  const dl = (id: string) => `/api/download/${id}`;

  const info: [string, string | null | undefined][] = primary
    ? [[dict.detail.fileName, primary.file_name], [dict.detail.version, primary.version || app.version], [dict.detail.size, primary.file_size],
       [dict.detail.format, primary.file_type], [dict.detail.android, app.android_requirement], [dict.detail.updated, date]]
    : [[dict.detail.version, app.version], [dict.detail.android, app.android_requirement], [dict.detail.updated, date]];

  return (
    <div className="mx-auto max-w-5xl px-4 pb-10 pt-28 sm:px-6">
      {app.status === "draft" && (
        <p className="mb-4 rounded-xl border border-yellow-500/40 bg-yellow-500/10 px-4 py-2 text-sm text-yellow-500">{dict.detail.draft}</p>
      )}

      <header data-reveal className="gradient-border flex flex-col gap-5 rounded-3xl p-5 shadow-card sm:flex-row sm:items-center sm:p-8">
        <AppIcon url={app.icon_url} name={name} size={112} />
        <div className="min-w-0">
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-4xl">{name}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
            {cat && <Link href={`/catalog?category=${app.category!.slug}`} className="font-semibold text-accent hover:underline">{cat}</Link>}
            {app.version && <span>v{app.version}</span>}
            <span className="inline-flex items-center gap-1"><Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />{Number(app.rating).toFixed(1)}</span>
            <span>{dict.detail.updated}: {date}</span>
            {app.developer && <span>{dict.detail.developer}: {app.developer}</span>}
            <span>{app.download_count.toLocaleString(locale === "en" ? "en-US" : "id-ID")} {dict.detail.downloads}</span>
          </div>
        </div>
      </header>

      <section data-reveal className="mt-6 space-y-4">
        {primary ? (
          <a href={dl(primary.id)} target="_blank" rel="noopener noreferrer nofollow" className={buttonCls("primary", "lg", "w-full animate-none text-lg tracking-wide sm:w-auto sm:min-w-80")}>
            <Download className="h-5 w-5" /> {dict.detail.download}
          </a>
        ) : (
          <p className="rounded-xl border border-border bg-surface px-4 py-3 text-sm text-muted">{dict.detail.noFile}</p>
        )}
        {app.files.length > 1 && (
          <div>
            <p className="mb-2 text-sm font-semibold">{dict.detail.variants}</p>
            <ul className="space-y-2">
              {app.files.map((f) => (
                <li key={f.id} className="glass flex flex-wrap items-center justify-between gap-3 rounded-xl px-4 py-3">
                  <span className="min-w-0 text-sm">
                    <span className="block truncate font-semibold">{f.file_name}</span>
                    <span className="text-xs text-muted">{[f.version, f.file_size, f.file_type].filter(Boolean).join(" • ")}</span>
                  </span>
                  <a href={dl(f.id)} target="_blank" rel="noopener noreferrer nofollow" className={buttonCls("subtle", "sm")}><Download className="h-4 w-4" /> {dict.detail.download.split(" ")[0]}</a>
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="flex flex-col gap-3 sm:flex-row">
          {tutorial && <a href={tutorial} target="_blank" rel="noopener noreferrer" className={buttonCls("ghost", "md")}><PlayCircle className="h-4 w-4" />{dict.detail.howTo}</a>}
          {support && <a href={support} target="_blank" rel="noopener noreferrer" className={buttonCls("ghost", "md")}><LifeBuoy className="h-4 w-4" />{dict.detail.support}</a>}
        </div>
      </section>

      {desc && (
        <section data-reveal className="mt-10">
          <h2 className="mb-3 text-xl font-bold">{dict.detail.about}</h2>
          <p className="whitespace-pre-line leading-relaxed text-muted">{desc}</p>
        </section>
      )}

      {app.screenshots.length > 0 && (
        <section data-reveal className="mt-10">
          <h2 className="mb-3 text-xl font-bold">{dict.detail.screenshots}</h2>
          <div className="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 sm:mx-0 sm:px-0">
            {app.screenshots.map((sh, i) => (
              <Image
                key={sh.id} src={storageUrl(BUCKETS.screenshots, sh.image_path)} alt={`${name} ${i + 1}`}
                width={260} height={462} unoptimized loading="lazy"
                className="h-[420px] w-auto shrink-0 snap-start rounded-2xl border border-border bg-surface object-cover"
              />
            ))}
          </div>
        </section>
      )}

      <section data-reveal className="mt-10">
        <h2 className="mb-3 text-xl font-bold">{dict.detail.fileInfo}</h2>
        <dl className="gradient-border grid gap-x-8 gap-y-3 rounded-2xl p-5 sm:grid-cols-2">
          {info.filter(([, v]) => v).map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 border-b border-border/60 pb-2 text-sm last:border-0">
              <dt className="text-muted">{k}</dt>
              <dd className="min-w-0 truncate text-right font-semibold">{v}</dd>
            </div>
          ))}
        </dl>
      </section>

      {related.length > 0 && (
        <section className="mt-12">
          <h2 data-reveal className="mb-4 text-xl font-bold">{dict.detail.related}</h2>
          <AppGrid>{related.map((a) => <AppCard key={a.id} app={a} />)}</AppGrid>
        </section>
      )}

      <aside data-reveal className="mt-12 rounded-2xl border border-border bg-surface/60 p-5 text-sm text-muted">
        <p className="mb-1 font-bold text-foreground">{dict.detail.disclaimerTitle}</p>
        <p>{dict.detail.disclaimer}</p>
      </aside>
    </div>
  );
}
