import type { Metadata } from "next";
import { UsersRound } from "lucide-react";

export const metadata: Metadata = {
  title: "Team",
};

export default function TeamPage() {
  return (
    <div>
      <header>
        <h1 className="text-[30px] leading-tight font-bold tracking-[-0.03em] text-foreground">Team</h1>
        <p className="mt-2 text-sm text-muted-foreground">Manage who can access this workspace.</p>
      </header>

      <section
        aria-label="Team management"
        className="mt-8 rounded-[28px] border border-border bg-card p-6 shadow-xs lg:p-8"
      >
        <div className="flex max-w-xl items-start gap-4">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-[14px] bg-accent text-accent-foreground">
            <UsersRound className="size-5" />
          </span>
          <div>
            <h2 className="text-base font-semibold text-foreground">Invite links are next</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Member management and copy-link invites arrive in Phase 2. Your owner account can sign in
              and access the workspace now.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
