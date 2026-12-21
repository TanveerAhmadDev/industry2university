"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ComponentType, ReactNode, useEffect, useMemo, useRef, useState } from "react";
import {
  Briefcase, ChevronRight, FolderKanban, Heart, LayoutGrid, LogOut, Monitor, Moon,
  PlusCircle, Search, Sun, Users,
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useTheme, ThemePref } from "@/lib/theme";
import { cn, ROLE_LABEL } from "@/lib/utils";
import type { Role } from "@/lib/types";
import { BrandMark } from "./brand";
import { Avatar } from "./ui";
import { Command, CommandPalette } from "./command-palette";

type NavItem = {
  href: string;
  label: string;
  short: string;
  icon: ComponentType<{ className?: string }>;
  match: (p: string) => boolean;
};

const detail = (p: string) => /^\/dashboard\/projects\/\d+/.test(p);

const NAV: Record<Role, NavItem[]> = {
  industry: [
    { href: "/dashboard", label: "Your problems", short: "Problems", icon: LayoutGrid, match: (p) => p === "/dashboard" || detail(p) },
    { href: "/dashboard/projects/new", label: "Post a problem", short: "Post", icon: PlusCircle, match: (p) => p === "/dashboard/projects/new" },
  ],
  uni_admin: [
    { href: "/dashboard", label: "Opportunities", short: "Explore", icon: Search, match: (p) => p === "/dashboard" },
    { href: "/dashboard/work", label: "Awarded projects", short: "Awarded", icon: FolderKanban, match: (p) => p.startsWith("/dashboard/work") || detail(p) },
    { href: "/dashboard/students", label: "Students", short: "Students", icon: Users, match: (p) => p.startsWith("/dashboard/students") },
  ],
  student: [
    { href: "/dashboard", label: "Open problems", short: "Explore", icon: Search, match: (p) => p === "/dashboard" },
    { href: "/dashboard/interests", label: "My interests", short: "Interests", icon: Heart, match: (p) => p.startsWith("/dashboard/interests") },
    { href: "/dashboard/work", label: "My projects", short: "Projects", icon: Briefcase, match: (p) => p.startsWith("/dashboard/work") || detail(p) },
  ],
};

const THEMES: { k: ThemePref; icon: typeof Sun; label: string }[] = [
  { k: "light", icon: Sun, label: "Light" },
  { k: "dark", icon: Moon, label: "Dark" },
  { k: "system", icon: Monitor, label: "System" },
];

/** Theme switch styled for the always-dark sidebar */
function ThemeSwitch() {
  const { pref, setPref } = useTheme();
  return (
    <div className="flex rounded-lg border border-side-line p-0.5" role="radiogroup" aria-label="Theme">
      {THEMES.map(({ k, icon: I, label }) => (
        <button key={k} type="button" role="radio" aria-checked={pref === k} onClick={() => setPref(k)} title={label}
          className={cn("grid h-6 flex-1 place-items-center rounded-md transition-colors",
            pref === k ? "bg-white/10 text-side-ink" : "text-side-muted hover:text-side-ink")}>
          <I className="h-3.5 w-3.5" />
          <span className="sr-only">{label}</span>
        </button>
      ))}
    </div>
  );
}

function ShortcutHint({ className }: { className?: string }) {
  const [mac, setMac] = useState(false);
  useEffect(() => setMac(/Mac|iPhone|iPad/.test(navigator.platform)), []);
  return <span className={className}>{mac ? "⌘K" : "Ctrl K"}</span>;
}

function MobileUserMenu() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const close = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", esc); };
  }, []);
  if (!user) return null;
  return (
    <div ref={ref} className="relative">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-label="Account menu" aria-expanded={open} className="rounded-full">
        <Avatar name={user.name} size="sm" />
      </button>
      {open && (
        <div className="absolute right-0 top-10 z-50 w-60 rounded-xl border border-side-line bg-side p-1.5 text-side-ink shadow-pop animate-fade-in">
          <div className="px-2 py-1.5">
            <p className="truncate text-[13px] font-medium">{user.name}</p>
            <p className="truncate text-xs text-side-muted">{user.email}</p>
          </div>
          <div className="px-2 py-1.5"><ThemeSwitch /></div>
          <button type="button" onClick={logout} className="flex h-8 w-full items-center gap-2 rounded-lg px-2 text-[13px] text-side-muted hover:bg-white/5 hover:text-side-ink">
            <LogOut className="h-4 w-4" /> Sign out
          </button>
        </div>
      )}
    </div>
  );
}

export function Shell({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const { setPref } = useTheme();
  const pathname = usePathname();
  const router = useRouter();
  const [palette, setPalette] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setPalette((o) => !o); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const nav = user ? NAV[user.role] : [];
  const commands = useMemo<Command[]>(() => [
    ...nav.map((n) => ({ id: n.href, label: n.label, group: "Go to", icon: n.icon, run: () => router.push(n.href) })),
    ...THEMES.map((t) => ({ id: `theme-${t.k}`, label: `Use ${t.label.toLowerCase()} theme`, group: "Preferences", icon: t.icon, keywords: "appearance dark light mode", run: () => setPref(t.k) })),
    { id: "logout", label: "Sign out", group: "Account", icon: LogOut, keywords: "log out exit", run: logout },
  ], [nav, router, setPref, logout]);

  if (!user) return null;
  const current = nav.find((n) => n.match(pathname));
  const crumb = detail(pathname) ? "Project" : current?.label;

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[232px_1fr]">
      <aside className="sticky top-0 hidden h-screen flex-col border-r border-side-line bg-side text-side-ink lg:flex" aria-label="Sidebar">
        <div className="flex h-12 items-center gap-2 px-4">
          <Link href="/dashboard" className="flex items-center gap-2 text-sm font-semibold tracking-tight">
            <BrandMark className="h-5 w-5" /> ITU
          </Link>
          <span className="ml-auto rounded border border-side-line px-1.5 text-[11px] leading-[18px] text-side-muted">{ROLE_LABEL[user.role]}</span>
        </div>

        <div className="px-3 pb-3">
          <button type="button" onClick={() => setPalette(true)}
            className="flex h-8 w-full items-center gap-2 rounded-lg border border-side-line bg-white/[0.03] px-2.5 text-[13px] text-side-muted transition-colors hover:border-white/15 hover:text-side-ink">
            <Search className="h-3.5 w-3.5" />
            <span className="flex-1 text-left">Jump to…</span>
            <ShortcutHint className="text-[11px]" />
          </button>
        </div>

        <p className="px-5 pb-1 pt-2 text-[11px] font-medium text-side-muted">Workspace</p>
        <nav className="flex-1 space-y-px px-3" aria-label="Main">
          {nav.map((n) => {
            const active = n.match(pathname);
            const I = n.icon;
            return (
              <Link key={n.href} href={n.href} aria-current={active ? "page" : undefined}
                className={cn("flex h-8 items-center gap-2.5 rounded-lg px-2 text-[13px] transition-colors",
                  active ? "bg-white/[0.08] font-medium text-side-ink" : "text-side-muted hover:bg-white/[0.04] hover:text-side-ink")}>
                <I className={cn("h-4 w-4", active && "text-accent")} />
                {n.label}
              </Link>
            );
          })}
        </nav>

        <div className="space-y-2.5 border-t border-side-line p-3">
          <ThemeSwitch />
          <div className="flex items-center gap-2.5 px-1">
            <Avatar name={user.name} size="sm" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-medium">{user.name}</p>
              <p className="truncate text-[11px] text-side-muted">{user.email}</p>
            </div>
            <button type="button" onClick={logout} title="Sign out" aria-label="Sign out"
              className="grid h-7 w-7 place-items-center rounded-md text-side-muted hover:bg-white/5 hover:text-side-ink">
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </aside>

      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex h-12 items-center gap-3 border-b border-line bg-canvas/85 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <Link href="/dashboard" className="flex items-center gap-2 lg:hidden" aria-label="ITU home">
            <BrandMark className="h-5 w-5" />
          </Link>
          <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-[13px]">
            <span className="hidden text-muted sm:inline">{ROLE_LABEL[user.role]}</span>
            <ChevronRight className="hidden h-3.5 w-3.5 text-faint sm:block" />
            <span className="truncate font-medium">{crumb || "Dashboard"}</span>
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <button type="button" onClick={() => setPalette(true)} aria-label="Open command menu"
              className="inline-flex h-7 items-center gap-2 rounded-lg border border-line bg-surface px-2 text-xs text-muted hover:text-ink">
              <Search className="h-3.5 w-3.5" />
              <ShortcutHint className="hidden sm:inline" />
            </button>
            <div className="lg:hidden"><MobileUserMenu /></div>
          </div>
        </header>

        <main className="px-4 pb-28 pt-6 sm:px-6 lg:px-8 lg:pb-12">
          <div className="mx-auto max-w-6xl">{children}</div>
        </main>
      </div>

      {/* Mobile bottom navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden" aria-label="Main">
        <div className="mx-auto flex max-w-md">
          {nav.map((n) => {
            const active = n.match(pathname);
            const I = n.icon;
            return (
              <Link key={n.href} href={n.href} aria-current={active ? "page" : undefined}
                className={cn("flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] font-medium", active ? "text-accent" : "text-muted")}>
                <I className="h-[18px] w-[18px]" />
                {n.short}
              </Link>
            );
          })}
        </div>
      </nav>

      <CommandPalette open={palette} onClose={() => setPalette(false)} commands={commands} />
    </div>
  );
}
