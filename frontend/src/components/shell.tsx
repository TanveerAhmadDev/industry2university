"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ComponentType, ReactNode, useEffect, useRef, useState } from "react";
import {
  Briefcase,
  Building2,
  FolderKanban,
  GraduationCap,
  Heart,
  LayoutGrid,
  LogOut,
  Monitor,
  Moon,
  PlusCircle,
  Search,
  Sun,
  Users,
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useTheme, ThemePref } from "@/lib/theme";
import { cn, ROLE_LABEL } from "@/lib/utils";
import type { Role } from "@/lib/types";
import { Brand, BrandMark } from "./brand";
import { Avatar } from "./ui";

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
    {
      href: "/dashboard",
      label: "Your problems",
      short: "Problems",
      icon: LayoutGrid,
      match: (p) => p === "/dashboard" || detail(p),
    },
    {
      href: "/dashboard/projects/new",
      label: "Post a problem",
      short: "Post",
      icon: PlusCircle,
      match: (p) => p === "/dashboard/projects/new",
    },
  ],
  uni_admin: [
    {
      href: "/dashboard",
      label: "Opportunities",
      short: "Explore",
      icon: Search,
      match: (p) => p === "/dashboard",
    },
    {
      href: "/dashboard/work",
      label: "Awarded projects",
      short: "Awarded",
      icon: FolderKanban,
      match: (p) => p.startsWith("/dashboard/work") || detail(p),
    },
    {
      href: "/dashboard/students",
      label: "Students",
      short: "Students",
      icon: Users,
      match: (p) => p.startsWith("/dashboard/students"),
    },
  ],
  student: [
    {
      href: "/dashboard",
      label: "Open problems",
      short: "Explore",
      icon: Search,
      match: (p) => p === "/dashboard",
    },
    {
      href: "/dashboard/interests",
      label: "My interests",
      short: "Interests",
      icon: Heart,
      match: (p) => p.startsWith("/dashboard/interests"),
    },
    {
      href: "/dashboard/work",
      label: "My projects",
      short: "Projects",
      icon: Briefcase,
      match: (p) => p.startsWith("/dashboard/work") || detail(p),
    },
  ],
};

const ROLE_ICON = {
  industry: Building2,
  uni_admin: GraduationCap,
  student: GraduationCap,
};

function ThemeSwitch({ compact }: { compact?: boolean }) {
  const { pref, setPref } = useTheme();
  const opts: { k: ThemePref; icon: typeof Sun; label: string }[] = [
    { k: "light", icon: Sun, label: "Light" },
    { k: "dark", icon: Moon, label: "Dark" },
    { k: "system", icon: Monitor, label: "System" },
  ];
  return (
    <div
      className={cn(
        "inline-flex rounded-lg bg-ink/[0.05] p-0.5",
        !compact && "w-full",
      )}
      role="radiogroup"
      aria-label="Theme"
    >
      {opts.map(({ k, icon: I, label }) => (
        <button
          key={k}
          role="radio"
          aria-checked={pref === k}
          onClick={() => setPref(k)}
          title={label}
          className={cn(
            "grid h-7 flex-1 place-items-center rounded-md px-2 transition-all",
            pref === k
              ? "bg-surface text-ink shadow-card"
              : "text-faint hover:text-ink",
          )}
        >
          <I className="h-3.5 w-3.5" />
          <span className="sr-only">{label}</span>
        </button>
      ))}
    </div>
  );
}

function UserMenu() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node))
        setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);
  if (!user) return null;
  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-label="Account menu"
        aria-expanded={open}
        className="rounded-full"
      >
        <Avatar name={user.name} size="sm" />
      </button>
      {open && (
        <div className="absolute right-0 top-11 z-50 w-64 rounded-xl border border-line bg-surface p-2 shadow-pop animate-fade-in">
          <div className="px-2 py-2">
            <p className="truncate text-sm font-medium">{user.name}</p>
            <p className="truncate text-xs text-muted">{user.email}</p>
          </div>
          <div className="px-2 pb-2">
            <ThemeSwitch />
          </div>
          <button
            onClick={logout}
            className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-sm text-muted hover:bg-ink/5 hover:text-ink"
          >
            <LogOut className="h-4 w-4" /> Sign out
          </button>
        </div>
      )}
    </div>
  );
}

export function Shell({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const pathname = usePathname();
  if (!user) return null;
  const nav = NAV[user.role];
  const RoleIcon = ROLE_ICON[user.role];

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[256px_1fr]">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen flex-col border-r border-line bg-surface/80 backdrop-blur lg:flex">
        <div className="px-5 pb-5 pt-5">
          <Brand href="/dashboard" />
        </div>

        <div className="mx-3 mb-4 flex items-center gap-2.5 rounded-xl bg-subtle px-3 py-2.5 ring-1 ring-inset ring-line">
          <span className="grid h-7 w-7 place-items-center rounded-lg bg-accent-soft text-accent-dark">
            <RoleIcon className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="text-[11px] font-medium uppercase tracking-wider text-faint">
              Workspace
            </p>
            <p className="truncate text-[13px] font-medium">
              {ROLE_LABEL[user.role]}
            </p>
          </div>
        </div>

        <p className="px-6 pb-2 text-[11px] font-medium uppercase tracking-wider text-faint">
          Menu
        </p>
        <nav className="flex-1 space-y-0.5 px-3">
          {nav.map((n) => {
            const active = n.match(pathname);
            const I = n.icon;
            return (
              <Link
                key={n.href}
                href={n.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "group relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
                  active
                    ? "bg-accent-soft font-medium text-accent-dark"
                    : "text-muted hover:bg-ink/[0.04] hover:text-ink",
                )}
              >
                {active && (
                  <span className="absolute -left-3 top-1.5 bottom-1.5 w-1 rounded-r-full bg-accent" />
                )}
                <I
                  className={cn(
                    "h-[18px] w-[18px]",
                    active ? "text-accent" : "text-faint group-hover:text-ink",
                  )}
                />
                {n.label}
              </Link>
            );
          })}
        </nav>

        <div className="space-y-3 border-t border-line p-4">
          <ThemeSwitch />
          <div className="flex items-center gap-3">
            <Avatar name={user.name} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{user.name}</p>
              <p className="truncate text-xs text-muted">{user.email}</p>
            </div>
            <button
              onClick={logout}
              title="Sign out"
              aria-label="Sign out"
              className="rounded-lg p-2 text-faint hover:bg-ink/5 hover:text-ink"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-surface/85 px-4 backdrop-blur-md lg:hidden">
        <Link
          href="/dashboard"
          className="flex items-center gap-2 font-semibold"
        >
          <BrandMark className="h-6 w-6" />
          ITU
        </Link>
        <UserMenu />
      </header>

      <main className="min-w-0 px-4 pb-28 pt-6 sm:px-8 lg:px-12 lg:py-10">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>

      {/* Mobile bottom navigation — thumb-friendly */}
      <nav
        className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
        aria-label="Main"
      >
        <div className="mx-auto flex max-w-md">
          {nav.map((n) => {
            const active = n.match(pathname);
            const I = n.icon;
            return (
              <Link
                key={n.href}
                href={n.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex flex-1 flex-col items-center gap-1 py-2.5 text-[11px] font-medium",
                  active ? "text-accent" : "text-muted",
                )}
              >
                <span
                  className={cn(
                    "grid h-7 w-12 place-items-center rounded-full transition-colors",
                    active && "bg-accent-soft",
                  )}
                >
                  <I className="h-[18px] w-[18px]" />
                </span>
                {n.short}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
