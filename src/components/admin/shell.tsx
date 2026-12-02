"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Bell, Boxes, ChevronRight, FolderOpen, LayoutDashboard, LogOut, Menu, PlusCircle, Search, Settings, Star, Tags, UserCircle, X } from "lucide-react";
import { logout } from "@/actions/auth";
import { LangSwitcher } from "@/components/site/lang-switcher";
import { ThemeToggle } from "@/components/site/theme-toggle";
import { useI18n } from "@/lib/i18n/provider";
import { cn } from "@/lib/utils";

export type LogItem = { id: string; action: string; entity_type: string; detail: string | null; created_at: string };

export function AdminShell({ email, siteName, logs, children }: { email: string; siteName: string; logs: LogItem[]; children: React.ReactNode }) {
  const { l, locale } = useI18n();
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState<"profile" | "notif" | null>(null);
  const wrap = useRef<HTMLDivElement>(null);

  useEffect(() => { setOpen(false); setMenu(null); }, [pathname]);
  useEffect(() => {
    const off = (e: MouseEvent) => { if (wrap.current && !wrap.current.contains(e.target as Node)) setMenu(null); };
    document.addEventListener("mousedown", off);
    return () => document.removeEventListener("mousedown", off);
  }, []);

  const nav = [
    { href: "/admin", label: "Dashboard", icon: LayoutDashboard, match: (p: string) => p === "/admin" },
    { href: "/admin/applications", label: l("Kelola Aplikasi", "Manage Applications"), icon: Boxes, match: (p: string) => p.startsWith("/admin/applications") && p !== "/admin/applications/new" },
    { href: "/admin/applications/new", label: l("Tambah Aplikasi", "Add New Application"), icon: PlusCircle, match: (p: string) => p === "/admin/applications/new" },
    { href: "/admin/categories", label: l("Kategori", "Categories"), icon: Tags, match: (p: string) => p.startsWith("/admin/categories") },
    { href: "/admin/files", label: "File Manager", icon: FolderOpen, match: (p: string) => p.startsWith("/admin/files") },
    { href: "/admin/ratings", label: "Ratings", icon: Star, match: (p: string) => p.startsWith("/admin/ratings") },
    { href: "/admin/settings", label: l("Pengaturan Website", "Website Settings"), icon: Settings, match: (p: string) => p.startsWith("/admin/settings") },
    { href: "/admin/profile", label: l("Profil Admin", "Admin Profile"), icon: UserCircle, match: (p: string) => p.startsWith("/admin/profile") },
  ];
  const current = nav.find((n) => n.match(pathname));
  const crumbs = [{ label: "Admin", href: "/admin" }, ...(current && current.href !== "/admin" ? [{ label: current.label, href: current.href }] : [])];
  if (/\/applications\/[^/]+\/edit$/.test(pathname)) crumbs.push({ label: l("Edit", "Edit"), href: pathname });

  const sidebar = (
    <div className="flex h-full flex-col gap-1 p-4">
      <Link href="/admin" className="mb-4 flex items-center gap-2.5 px-2 font-extrabold">
        <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-gradient text-white shadow-glow">{siteName.charAt(0)}</span>
        <span className="truncate text-sm">{siteName}</span>
      </Link>
      {nav.map(({ href, label, icon: Icon, match }) => (
        <Link key={href} href={href} className={cn("flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors", match(pathname) ? "bg-primary/15 text-primary" : "text-muted hover:bg-surface hover:text-foreground")}>
          <Icon className="h-4 w-4" /> {label}
        </Link>
      ))}
      <form action={logout} className="mt-auto">
        <button type="submit" className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-destructive transition-colors hover:bg-destructive/10">
          <LogOut className="h-4 w-4" /> Logout
        </button>
      </form>
    </div>
  );

  return (
    <div className="min-h-dvh lg:pl-64">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 border-r border-border bg-surface/80 backdrop-blur lg:block">{sidebar}</aside>

      <AnimatePresence>
        {open && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-40 bg-black/60 lg:hidden" onClick={() => setOpen(false)} />
            <motion.aside initial={{ x: -280 }} animate={{ x: 0 }} exit={{ x: -280 }} transition={{ type: "tween", duration: 0.25 }} className="fixed inset-y-0 left-0 z-50 w-64 border-r border-border bg-surface lg:hidden">
              <button type="button" aria-label="Close" onClick={() => setOpen(false)} className="absolute right-3 top-4 grid h-8 w-8 place-items-center rounded-lg text-muted"><X className="h-4 w-4" /></button>
              {sidebar}
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <header className="glass sticky top-0 z-30 flex h-16 items-center gap-3 border-x-0 border-t-0 px-4 sm:px-6">
        <button type="button" aria-label="Menu" onClick={() => setOpen(true)} className="grid h-10 w-10 place-items-center rounded-xl border border-border lg:hidden"><Menu className="h-5 w-5" /></button>
        <nav aria-label="Breadcrumb" className="hidden min-w-0 items-center gap-1 text-sm sm:flex">
          {crumbs.map((c, i) => (
            <span key={c.href} className="flex items-center gap-1">
              {i > 0 && <ChevronRight className="h-3.5 w-3.5 text-muted" />}
              <Link href={c.href} className={i === crumbs.length - 1 ? "font-semibold" : "text-muted hover:text-foreground"}>{c.label}</Link>
            </span>
          ))}
        </nav>
        <form onSubmit={(e) => { e.preventDefault(); const q = String(new FormData(e.currentTarget).get("q") ?? "").trim(); router.push(`/admin/applications${q ? `?q=${encodeURIComponent(q)}` : ""}`); }} className="relative ml-auto hidden w-64 md:block">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input name="q" placeholder={l("Cari aplikasi...", "Search apps...")} className="h-10 w-full rounded-xl border border-border bg-surface pl-9 pr-3 text-sm" />
        </form>
        <div ref={wrap} className="relative ml-auto flex items-center gap-2 md:ml-0">
          <LangSwitcher />
          <ThemeToggle />
          <button type="button" aria-label="Notifications" onClick={() => setMenu(menu === "notif" ? null : "notif")} className="relative grid h-10 w-10 place-items-center rounded-xl border border-border bg-card/60">
            <Bell className="h-4 w-4" />
            {logs.length > 0 && <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-accent" />}
          </button>
          <button type="button" aria-label="Profile" onClick={() => setMenu(menu === "profile" ? null : "profile")} className="grid h-10 w-10 place-items-center rounded-xl bg-brand-gradient font-bold text-white">{email.charAt(0).toUpperCase()}</button>
          <AnimatePresence>
            {menu && (
              <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} className="glass absolute right-0 top-12 z-50 w-72 overflow-hidden rounded-2xl shadow-card">
                {menu === "profile" ? (
                  <div className="p-2">
                    <p className="truncate px-3 py-2 text-xs text-muted">{email}</p>
                    <Link href="/admin/profile" className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm hover:bg-primary/10"><UserCircle className="h-4 w-4" /> {l("Profil Admin", "Admin Profile")}</Link>
                    <Link href="/" target="_blank" className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm hover:bg-primary/10">{l("Lihat website", "View website")}</Link>
                    <form action={logout}><button type="submit" className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm text-destructive hover:bg-destructive/10"><LogOut className="h-4 w-4" /> Logout</button></form>
                  </div>
                ) : (
                  <div>
                    <p className="border-b border-border px-4 py-3 text-sm font-bold">{l("Aktivitas terbaru", "Recent activity")}</p>
                    {logs.length === 0 ? <p className="px-4 py-5 text-center text-sm text-muted">{l("Belum ada aktivitas", "No activity yet")}</p> : (
                      <ul className="max-h-72 divide-y divide-border overflow-y-auto">
                        {logs.map((x) => (
                          <li key={x.id} className="px-4 py-2.5 text-xs">
                            <span className="font-semibold">{x.action} {x.entity_type}</span>{x.detail && <span className="text-muted"> · {x.detail}</span>}
                            <span className="block text-muted">{new Date(x.created_at).toLocaleString(locale === "en" ? "en-US" : "id-ID")}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">{children}</main>
    </div>
  );
}
