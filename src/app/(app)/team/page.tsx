import type { Metadata } from "next";
import { and, desc, eq, gt, isNull } from "drizzle-orm";
import { Link2, Lock, Plus } from "lucide-react";
import { db } from "@/db";
import { invitations, memberships, users } from "@/db/schema";
import { CopyInviteLinkButton } from "@/components/team/copy-invite-link-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getAppUrl } from "@/lib/app-url";
import { requireAuthContext } from "@/lib/auth-context";
import { formatDate, getInitials } from "@/lib/format";
import { createInviteAction } from "./actions";

export const metadata: Metadata = {
  title: "Team",
};

export default async function TeamPage() {
  const context = await requireAuthContext();
  const isOwner = context.role === "OWNER";

  const members = await db
    .select({
      id: memberships.id,
      userId: memberships.userId,
      role: memberships.role,
      joinedAt: memberships.createdAt,
      name: users.name,
      email: users.email,
    })
    .from(memberships)
    .innerJoin(users, eq(memberships.userId, users.id))
    .where(eq(memberships.workspaceId, context.workspaceId))
    .orderBy(memberships.createdAt);

  let activeInvite: { token: string; expiresAt: Date } | null = null;
  if (isOwner) {
    const rows = await db
      .select({ token: invitations.token, expiresAt: invitations.expiresAt })
      .from(invitations)
      .where(
        and(
          eq(invitations.workspaceId, context.workspaceId),
          isNull(invitations.usedAt),
          gt(invitations.expiresAt, new Date()),
        ),
      )
      .orderBy(desc(invitations.createdAt))
      .limit(1);
    activeInvite = rows[0] ?? null;
  }

  const inviteUrl = activeInvite ? `${await getAppUrl()}/invite/${activeInvite.token}` : null;

  return (
    <div>
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[30px] leading-tight font-bold tracking-[-0.03em] text-foreground">Team</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Manage who can access {context.workspaceName}.
          </p>
        </div>
        {isOwner ? (
          <form action={createInviteAction}>
            <Button
              type="submit"
              className="h-11 rounded-md px-4 text-[13px] font-semibold shadow-xs hover:bg-primary-hover"
            >
              <Plus className="size-4" />
              {activeInvite ? "Create new link" : "Create invite link"}
            </Button>
          </form>
        ) : null}
      </header>

      {isOwner ? (
        <section
          aria-label="Invite link"
          className="mt-8 rounded-[28px] border border-border bg-card p-5 shadow-xs lg:p-6"
        >
          <div className="flex items-start gap-3">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-[14px] bg-accent text-accent-foreground">
              <Link2 className="size-5" />
            </span>
            <div>
              <h2 className="text-base font-semibold text-foreground">Invite a teammate</h2>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                One active link · single use · expires in 7 days · no email needed
              </p>
            </div>
          </div>

          {inviteUrl && activeInvite ? (
            <>
              <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                <Input
                  readOnly
                  aria-label="Invite link"
                  value={inviteUrl}
                  className="h-11 min-w-0 flex-1 rounded-md border-border bg-muted px-4 font-mono text-xs text-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50"
                />
                <CopyInviteLinkButton url={inviteUrl} />
              </div>
              <p className="mt-3 text-xs text-muted-foreground">
                Expires {formatDate(activeInvite.expiresAt)}. Creating a new link retires this one.
              </p>
            </>
          ) : (
            <div className="mt-5 rounded-[18px] bg-muted p-4 text-sm text-muted-foreground">
              No active invite link. Create one to share with a teammate.
            </div>
          )}
        </section>
      ) : null}

      <section
        aria-label="Members"
        className="mt-5 rounded-[28px] border border-border bg-card p-2 shadow-xs lg:p-0"
      >
        <div className="flex items-center justify-between px-4 pt-4 pb-3 lg:px-6">
          <h2 className="text-lg font-semibold tracking-[-0.02em] text-foreground">Members</h2>
          <span className="inline-flex h-6 items-center rounded-full bg-muted px-2.5 font-mono text-[10px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
            {members.length} {members.length === 1 ? "member" : "members"}
          </span>
        </div>

        <div className="hidden border-b border-border px-6 pb-3 font-mono text-[10px] font-medium tracking-[0.06em] text-muted-foreground uppercase lg:grid lg:grid-cols-[minmax(0,1fr)_140px_160px]">
          <span>Member</span>
          <span>Role</span>
          <span>Joined</span>
        </div>

        <ul className="divide-y divide-border">
          {members.map((member) => {
            const owner = member.role === "OWNER";
            const isYou = member.userId === context.userId;
            return (
              <li
                key={member.id}
                className="grid gap-3 px-4 py-4 lg:grid-cols-[minmax(0,1fr)_140px_160px] lg:items-center lg:px-6"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-secondary text-[11px] font-semibold text-secondary-foreground">
                    {getInitials(member.name)}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-foreground">{member.name}</p>
                    <p className="truncate text-xs text-muted-foreground">{member.email}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span
                    className={
                      owner
                        ? "inline-flex h-6 w-fit items-center rounded-full bg-secondary px-2.5 text-[10px] font-semibold text-secondary-foreground"
                        : "inline-flex h-6 w-fit items-center rounded-full bg-muted px-2.5 text-[10px] font-semibold text-muted-foreground"
                    }
                  >
                    {owner ? (isYou ? "Owner · you" : "Owner") : "Member"}
                  </span>
                  <span className="text-xs text-muted-foreground lg:hidden">
                    Joined {formatDate(member.joinedAt)}
                  </span>
                </div>

                <p className="hidden text-[13px] text-muted-foreground lg:block">
                  {formatDate(member.joinedAt)}
                </p>
              </li>
            );
          })}
        </ul>
      </section>

      <p className="mt-5 flex items-center gap-2 text-xs text-muted-foreground">
        <Lock className="size-3.5" />
        {isOwner
          ? "Only workspace members can view projects and tasks."
          : "Only the workspace owner can create invite links."}
      </p>
    </div>
  );
}
