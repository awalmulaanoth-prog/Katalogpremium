"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Menu, Search, X } from "lucide-react";
import { useI18n } from "@/lib/i18n/provider";
import { cn } from "@/lib/utils";
import { LangSwitcher } from "./lang-switcher";
import { SearchBox } from "./search-box";
import { ThemeToggle } from "./theme-toggle";

export function Navbar({ siteName, logoUrl }: { siteName: string; logoUrl: string | null }) {
  const { dict } = useI18n();
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 12);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  useEffect(() => { setOpen(false); setSearching(false); }, [pathname]);
  useEffect(() => {
    if (!searching) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setSearching(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [searching]);

  const links = [
    { href: "/", label: dict.nav.home },
    { href: "/catalog?category=aplikasi-android", label: dict.nav.apps },
    { href: "/catalog?category=game-android", label: dict.nav.games },
    { href: "/catalog?category=file-tools", label: dict.nav.tools },
  ];

  return (
    <header className={cn("fixed inset-x-0 top-0 z-50 transition-all duration-300", scrolled || open ? "glass border-x-0 border-t-0 shadow-card" : "border-b border-transparent")}>
      <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5 font-extrabold tracking-tight">
          {logoUrl ? (
            <Image src={logoUrl} alt={siteName} width={36} height={36} unoptimized className="h-9 w-9 rounded-xl object-cover" />
          ) : (
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-gradient text-white shadow-glow">{siteName.charAt(0)}</span>
          )}
          <span className="hidden text-sm sm:inline">{siteName}</span>
        </Link>

        <ul className="hidden items-center gap-1 md:flex">
          {links.map((l) => (
            <li key={l.href}>
              <Link href={l.href} className="rounded-xl px-4 py-2 text-sm font-medium text-muted transition-colors hover:bg-primary/10 hover:text-foreground">
                {l.label}
              </Link>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-2">
          <button type="button" aria-label={dict.nav.search} onClick={() => setSearching(true)}
            className="grid h-10 w-10 place-items-center rounded-xl border border-border bg-card/60 transition-colors hover:border-primary/50">
            <Search className="h-4 w-4" />
          </button>
          <LangSwitcher />
          <ThemeToggle />
          <button type="button" aria-label={dict.nav.menu} aria-expanded={open} onClick={() => setOpen((v) => !v)}
            className="grid h-10 w-10 place-items-center rounded-xl border border-border bg-card/60 md:hidden">
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </nav>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25 }} className="overflow-hidden md:hidden"
          >
            <ul className="space-y-1 px-4 pb-4">
              {links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="block rounded-xl px-4 py-3 text-base font-medium hover:bg-primary/10">{l.label}</Link>
                </li>
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {searching && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] bg-background/80 px-4 pt-24 backdrop-blur-md" onClick={() => setSearching(false)}
          >
            <motion.div
              initial={{ y: -16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -16, opacity: 0 }}
              className="mx-auto max-w-2xl" onClick={(e) => e.stopPropagation()}
            >
              <SearchBox autoFocus onDone={() => setSearching(false)} />
              <button type="button" onClick={() => setSearching(false)} className="mx-auto mt-4 block text-sm text-muted hover:text-foreground">
                {dict.search.close}
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
