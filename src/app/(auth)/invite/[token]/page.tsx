import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { auth } from "@/auth";
import { AcceptInviteForm } from "@/components/auth/accept-invite-form";
import { AuthLayout } from "@/components/auth/auth-layout";
import { db } from "@/db";
import { invitations, users, workspaces } from "@/db/schema";
import { hasWorkspace } from "@/lib/auth-context";
import { isInviteActive } from "@/lib/invites";
import { acceptInvite } from "@/lib/invite-actions";

export const metadata: Metadata = {
  title: "Accept invite",
};

export const dynamic = "force-dynamic";

type InvitePageProps = {
  params: Promise<{ token: string }>;
};

export default async function InvitePage({ params }: InvitePageProps) {
  const { token } = await params;

  if (!hasWorkspace()) redirect("/sign-in");

  const session = await auth();
  if (session?.user) redirect("/projects");

  const rows = await db
    .select({
      id: invitations.id,
      workspaceName: workspaces.name,
      inviterName: users.name,
      expiresAt: invitations.expiresAt,
      usedAt: invitations.usedAt,
    })
    .from(invitations)
    .innerJoin(workspaces, eq(invitations.workspaceId, workspaces.id))
    .innerJoin(users, eq(invitations.createdById, users.id))
    .where(eq(invitations.token, token))
    .limit(1);

  const invite = rows[0];
  const isActive = isInviteActive(invite);

  if (!invite || !isActive) {
    return (
      <AuthLayout
        brand={{
          eyebrow: "Graven · invite",
          title: "This link isn't active.",
          copy: "Ask the workspace owner for a fresh invite link.",
          bullets: [],
        }}
      >
        <h1 className="font-serif text-[24px] leading-[1.2] font-bold tracking-[-0.02em] text-foreground lg:text-[38px] lg:leading-[1.15]">
          Invite unavailable
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          This invite link is invalid, has expired, or has already been used. Ask the workspace owner
          for a new single-use link.
        </p>
        <Link
          href="/sign-in"
          className="mt-7 inline-flex h-12 w-full items-center justify-center rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover"
        >
          Go to sign in
        </Link>
      </AuthLayout>
    );
  }

  const workspaceInitial = invite.workspaceName.trim().charAt(0).toUpperCase() || "G";
  const boundAction = acceptInvite.bind(null, token);

  return (
    <AuthLayout
      brand={{
        eyebrow: "Graven · invite",
        title: "Join your team.",
        copy: `Create your account to join ${invite.workspaceName}.`,
        bullets: [],
      }}
    >
      <div className="flex items-center gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-[14px] bg-accent text-sm font-bold text-accent-foreground">
          {workspaceInitial}
        </span>
        <div>
          <p className="text-[15px] font-semibold text-foreground">{invite.workspaceName}</p>
          <p className="text-xs text-muted-foreground">Invite from {invite.inviterName}</p>
        </div>
      </div>

      <h1 className="mt-7 font-serif text-[24px] leading-[1.2] font-bold tracking-[-0.025em] text-foreground lg:mt-8 lg:text-[38px] lg:leading-[1.15]">
        Join {invite.workspaceName}
      </h1>
      <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground lg:text-sm">
        You&apos;ve been invited as a Member. Create your account to join the team.
      </p>

      <div className="mt-7 lg:mt-8">
        <AcceptInviteForm action={boundAction} />
      </div>

      <p className="mt-6 text-center text-xs leading-relaxed text-muted-foreground">
        Already a member?{" "}
        <Link href="/sign-in" className="font-medium text-accent-foreground hover:underline">
          Sign in
        </Link>
      </p>
    </AuthLayout>
  );
}
