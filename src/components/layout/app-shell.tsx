"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutGrid, LogOut, UsersRound } from "lucide-react";
import { BrandLockup } from "@/components/brand-mark";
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

export function AppShell({ user, workspace, role, signOutAction, children }: AppShellProps) {
  const pathname = usePathname();
  const roleLabel = role === "OWNER" ? "Owner" : "Member";
  const workspaceInitial = workspace.name.trim().charAt(0).toUpperCase() || "W";

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <div className="min-h-svh bg-background lg:grid lg:grid-cols-[240px_minmax(0,1fr)]">
      <aside className="hidden border-r border-border bg-sidebar lg:sticky lg:top-0 lg:flex lg:h-svh lg:flex-col lg:px-5 lg:py-6">
        <BrandLockup className="px-1" />

        <div className="mt-6 flex items-center gap-3 rounded-[18px] border border-border bg-card p-3 shadow-xs">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-[10px] bg-accent text-[13px] font-semibold text-accent-foreground">
            {workspaceInitial}
          </span>
          <div className="min-w-0">
            <p className="truncate text-[13px] font-semibold text-foreground">{workspace.name}</p>
            <p className="text-[10px] text-muted-foreground">{roleLabel} workspace</p>
          </div>
        </div>

        <p className="mt-6 px-1 font-mono text-[10px] font-medium tracking-[0.08em] text-muted-foreground uppercase">
          Workspace
        </p>
        <nav aria-label="Workspace" className="mt-2 space-y-1">
          {navItems.map((item) => {
            const active = isActive(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-11 items-center gap-3 rounded-[14px] px-3 text-[13px] transition-colors",
                  active
                    ? "bg-accent font-semibold text-accent-foreground"
                    : "font-medium text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                <Icon className="size-[18px]" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto flex items-center gap-2 rounded-[18px] border border-border bg-card p-3 shadow-xs">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-secondary text-[11px] font-semibold text-secondary-foreground">
            {user.initials}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] leading-tight font-semibold text-foreground">{user.name}</p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">{roleLabel}</p>
          </div>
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
      </aside>

      <div className="min-w-0">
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
