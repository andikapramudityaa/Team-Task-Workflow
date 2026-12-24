import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";
import { auth } from "@/auth";
import { db } from "@/db";
import { memberships, workspaces } from "@/db/schema";
import { AppShell } from "@/components/layout/app-shell";
import { getInitials } from "@/lib/format";
import { signOutAction } from "./actions";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session?.user?.id) redirect("/sign-in");

  const rows = await db
    .select({
      workspaceId: workspaces.id,
      workspaceName: workspaces.name,
      role: memberships.role,
    })
    .from(memberships)
    .innerJoin(workspaces, eq(memberships.workspaceId, workspaces.id))
    .where(eq(memberships.userId, session.user.id))
    .limit(1);

  const membership = rows[0];

  if (!membership) {
    return (
      <main className="flex min-h-svh items-center justify-center bg-background px-5 py-10">
        <div className="w-full max-w-md rounded-[22px] border border-border bg-card p-6 shadow-xs">
          <h1 className="font-serif text-2xl font-bold tracking-[-0.02em]">No workspace yet</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Your account is signed in, but it is not linked to a workspace. Ask the owner for an invite
            link, then sign in again.
          </p>
          <form action={signOutAction} className="mt-6">
            <button
              type="submit"
              className="h-11 w-full rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground"
            >
              Sign out
            </button>
          </form>
        </div>
      </main>
    );
  }

  const name = session.user.name ?? "Teammate";
  const email = session.user.email ?? "";

  return (
    <AppShell
      user={{ name, email, initials: getInitials(name) }}
      workspace={{ id: membership.workspaceId, name: membership.workspaceName }}
      role={membership.role}
      signOutAction={signOutAction}
    >
      {children}
    </AppShell>
  );
}
