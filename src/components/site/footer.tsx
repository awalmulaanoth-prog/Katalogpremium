import Link from "next/link";
import { getCategories } from "@/lib/data";
import { getDict } from "@/lib/i18n/server";
import { getSettings, siteName } from "@/lib/settings";
import { loc } from "@/lib/types";

export async function Footer() {
  const [{ locale, dict }, s, cats] = await Promise.all([getDict(), getSettings(), getCategories()]);
  const name = siteName(s);
  const extra = (s.footer_links ?? "").split("\n").map((l) => l.split("|").map((x) => x.trim())).filter((p) => p[0] && /^https?:\/\//i.test(p[1] ?? ""));
  const socials = [["Telegram", s.social_telegram], ["WhatsApp", s.social_whatsapp], ["Instagram", s.social_instagram], ["YouTube", s.social_youtube]].filter(([, u]) => u);
  const col = "mb-3 text-sm font-bold";
  const a = "block py-1 text-sm text-muted transition-colors hover:text-foreground";

  return (
    <footer data-reveal className="mt-16 border-t border-border bg-surface/60">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-2 lg:grid-cols-4">
        <div>
          <p className="text-lg font-extrabold">{name}</p>
          <p className="mt-2 max-w-xs text-sm text-muted">{s.footer_description || dict.footer.defaultDesc}</p>
          {socials.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {socials.map(([n, u]) => (
                <a key={n} href={u} target="_blank" rel="noopener noreferrer" className="rounded-lg border border-border px-3 py-1.5 text-xs font-semibold hover:border-primary/50">{n}</a>
              ))}
            </div>
          )}
        </div>
        <div>
          <p className={col}>{dict.footer.quick}</p>
          <Link href="/" className={a}>{dict.nav.home}</Link>
          <Link href="/catalog" className={a}>{dict.catalog.title}</Link>
          {extra.map(([label, url]) => <a key={url} href={url} target="_blank" rel="noopener noreferrer" className={a}>{label}</a>)}
        </div>
        <div>
          <p className={col}>{dict.footer.categories}</p>
          {cats.map((c) => <Link key={c.id} href={`/catalog?category=${c.slug}`} className={a}>{loc(locale, c.name_id, c.name_en)}</Link>)}
        </div>
        <div>
          <p className={col}>{dict.footer.help}</p>
          {s.tutorial_url && <a href={s.tutorial_url} target="_blank" rel="noopener noreferrer" className={a}>{dict.footer.tutorial}</a>}
          {s.support_url && <a href={s.support_url} target="_blank" rel="noopener noreferrer" className={a}>{dict.footer.support}</a>}
          <Link href="/legal/privacy" className={a}>{dict.footer.privacy}</Link>
          <Link href="/legal/terms" className={a}>{dict.footer.terms}</Link>
          <Link href="/legal/disclaimer" className={a}>{dict.footer.disclaimer}</Link>
        </div>
      </div>
      <div className="border-t border-border px-4 py-5 text-center text-xs text-muted">
        {s.copyright_text || `© ${new Date().getFullYear()} ${name}. ${dict.footer.rights}`}
      </div>
    </footer>
  );
}
