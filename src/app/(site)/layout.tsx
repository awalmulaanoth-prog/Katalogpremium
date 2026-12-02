import { Footer } from "@/components/site/footer";
import { Navbar } from "@/components/site/navbar";
import { ScrollEffects, SmoothScroll } from "@/components/site/smooth-scroll";
import { getSettings, siteName } from "@/lib/settings";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const s = await getSettings();
  return (
    <>
      <SmoothScroll />
      <ScrollEffects />
      <Navbar siteName={siteName(s)} logoUrl={s.logo_url || null} />
      <main className="min-h-dvh">{children}</main>
      <Footer />
    </>
  );
}
