"use client";

import { useCallback, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutGrid,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  UsersRound,
} from "lucide-react";
import { BrandLockup, BrandMark } from "@/components/brand-mark";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Role } from "@/lib/permissions";

type AppShellProps = {
  user: { name: string; email: string; initials: string };
  workspace: { id: string; name: string };
  role: Role;
  signOutAction: () => Promise<void>;
  children: React.ReactNode;
};

const navItems = [
  { href: "/projects", label: "Projects", icon: LayoutGrid },
  { href: "/team", label: "Team", icon: UsersRound },
];

const SIDEBAR_STORAGE_KEY = "teamwork.sidebar-collapsed";
const SIDEBAR_CHANGE_EVENT = "teamwork:sidebar-change";

function subscribeToSidebar(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(SIDEBAR_CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(SIDEBAR_CHANGE_EVENT, callback);
  };
}

function getSidebarSnapshot() {
  return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === "true";
}

function getSidebarServerSnapshot() {
  return false;
}

export function AppShell({ user, workspace, role, signOutAction, children }: AppShellProps) {
  const pathname = usePathname();
  const collapsed = useSyncExternalStore(
    subscribeToSidebar,
    getSidebarSnapshot,
    getSidebarServerSnapshot,
  );
  const roleLabel = role === "OWNER" ? "Owner" : "Member";
  const workspaceInitial = workspace.name.trim().charAt(0).toUpperCase() || "W";

  const toggleSidebar = useCallback(() => {
    const next = !getSidebarSnapshot();
    window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next));
    window.dispatchEvent(new Event(SIDEBAR_CHANGE_EVENT));
  }, []);

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <div className="min-h-svh bg-background lg:flex">
      <aside
        data-collapsed={collapsed}
        className={cn(
          "hidden border-r border-border bg-sidebar lg:sticky lg:top-0 lg:flex lg:h-svh lg:shrink-0 lg:flex-col lg:overflow-hidden lg:transition-[width,padding] lg:duration-200",
          collapsed ? "lg:w-[76px] lg:px-3 lg:py-5" : "lg:w-[240px] lg:px-5 lg:py-6",
        )}
      >
        {collapsed ? (
          <div className="flex flex-col items-center gap-3">
            <BrandMark className="size-8" />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={toggleSidebar}
              aria-label="Expand sidebar"
              aria-expanded={false}
              title="Expand sidebar"
              className="size-8 shrink-0 rounded-full text-muted-foreground hover:text-foreground"
            >
              <PanelLeftOpen className="size-4" />
            </Button>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-2">
            <BrandLockup className="min-w-0 px-1" />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={toggleSidebar}
              aria-label="Collapse sidebar"
              aria-expanded={true}
              title="Collapse sidebar"
              className="size-8 shrink-0 rounded-full text-muted-foreground hover:text-foreground"
            >
              <PanelLeftClose className="size-4" />
            </Button>
          </div>
        )}

        {collapsed ? (
          <div className="mt-5 flex justify-center">
            <span
              title={workspace.name}
              className="flex size-9 items-center justify-center rounded-[12px] bg-accent text-[13px] font-semibold text-accent-foreground"
            >
              {workspaceInitial}
            </span>
          </div>
        ) : (
          <div className="mt-6 flex items-center gap-3 rounded-[18px] border border-border bg-card p-3 shadow-xs">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-[10px] bg-accent text-[13px] font-semibold text-accent-foreground">
              {workspaceInitial}
            </span>
            <div className="min-w-0">
              <p className="truncate text-[13px] font-semibold text-foreground">{workspace.name}</p>
              <p className="text-[10px] text-muted-foreground">{roleLabel} workspace</p>
            </div>
          </div>
        )}

        {!collapsed ? (
          <p className="mt-6 px-1 font-mono text-[10px] font-medium tracking-[0.08em] text-muted-foreground uppercase">
            Workspace
          </p>
        ) : null}
        <nav aria-label="Workspace" className={cn("space-y-1", collapsed ? "mt-6" : "mt-2")}>
          {navItems.map((item) => {
            const active = isActive(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                aria-label={collapsed ? item.label : undefined}
                title={collapsed ? item.label : undefined}
                className={cn(
                  "flex h-11 items-center rounded-[14px] text-[13px] transition-colors",
                  collapsed ? "justify-center px-0" : "gap-3 px-3",
                  active
                    ? "bg-accent font-semibold text-accent-foreground"
                    : "font-medium text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                <Icon className="size-[18px] shrink-0" />
                {!collapsed ? item.label : null}
              </Link>
            );
          })}
        </nav>

        <div
          className={cn(
            "mt-auto flex border border-border bg-card shadow-xs",
            collapsed
              ? "flex-col items-center gap-2 rounded-[18px] p-2"
              : "items-center gap-2 rounded-[18px] p-3",
          )}
        >
          <span
            title={collapsed ? `${user.name} · ${roleLabel}` : undefined}
            className="flex size-8 shrink-0 items-center justify-center rounded-full bg-secondary text-[11px] font-semibold text-secondary-foreground"
          >
            {user.initials}
          </span>
          {!collapsed ? (
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] leading-tight font-semibold text-foreground">
                {user.name}
              </p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">{roleLabel}</p>
            </div>
          ) : null}
          <div className={cn("flex items-center", collapsed ? "flex-col gap-1" : "gap-1")}>
            <ThemeToggle className="size-8 shrink-0" />
            <form action={signOutAction}>
              <Button
                type="submit"
                variant="ghost"
                size="icon"
                className="size-8 shrink-0 rounded-full text-muted-foreground hover:text-foreground"
                aria-label="Sign out"
                title="Sign out"
              >
                <LogOut className="size-4" />
              </Button>
            </form>
          </div>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="flex items-center justify-between border-b border-border bg-sidebar px-5 py-4 lg:hidden">
          <BrandLockup markClassName="size-7" />
          <div className="flex items-center gap-1">
            <ThemeToggle />
            <form action={signOutAction}>
              <Button
                type="submit"
                variant="ghost"
                size="icon"
                className="rounded-full text-muted-foreground hover:text-foreground"
                aria-label="Sign out"
                title="Sign out"
              >
                <LogOut className="size-4" />
              </Button>
            </form>
          </div>
        </header>
        <nav
          aria-label="Workspace"
          className="flex gap-2 border-b border-border bg-sidebar px-4 py-2 lg:hidden"
        >
          {navItems.map((item) => {
            const active = isActive(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-10 flex-1 items-center justify-center gap-2 rounded-[14px] px-3 text-[13px] transition-colors",
                  active
                    ? "bg-accent font-semibold text-accent-foreground"
                    : "font-medium text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                <Icon className="size-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <main className="px-5 py-8 lg:px-8 lg:py-10">{children}</main>
      </div>
    </div>
  );
}
