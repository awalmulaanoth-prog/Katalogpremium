import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "@/components/toaster";
import { I18nProvider } from "@/lib/i18n/provider";
import { getLocale } from "@/lib/i18n/server";
import { getSettings, siteName } from "@/lib/settings";
import "./globals.css";

const font = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-sans", display: "swap" });

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  const name = siteName(s);
  const title = s.seo_title || name;
  const description = s.seo_description || s.site_description || undefined;
  let metadataBase: URL | undefined;
  try {
    metadataBase = new URL(s.site_url || process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000");
  } catch {
    metadataBase = undefined;
  }
  return {
    metadataBase,
    title: { default: title, template: `%s | ${name}` },
    description,
    keywords: s.seo_keywords ? s.seo_keywords.split(",").map((k) => k.trim()).filter(Boolean) : undefined,
    icons: s.favicon_url ? { icon: s.favicon_url } : undefined,
    openGraph: { title, description, siteName: name, type: "website", images: s.og_image_url ? [s.og_image_url] : undefined },
    twitter: { card: s.og_image_url ? "summary_large_image" : "summary", title, description },
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [locale, s] = await Promise.all([getLocale(), getSettings()]);
  return (
    <html lang={locale} className={font.variable} suppressHydrationWarning>
      <body>
        <ThemeProvider attribute="class" defaultTheme={s.default_theme === "light" ? "light" : "dark"} storageKey="kp-theme" disableTransitionOnChange>
          <I18nProvider locale={locale}>
            {children}
            <Toaster />
          </I18nProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
