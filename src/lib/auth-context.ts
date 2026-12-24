import { eq } from "drizzle-orm";
import { auth } from "@/auth";
import { db, sqlite } from "@/db";
import { memberships, workspaces } from "@/db/schema";
import type { Role } from "@/lib/permissions";

export type AuthContext = {
  userId: string;
  name: string;
  email: string;
  workspaceId: string;
  workspaceName: string;
  role: Role;
};

export function hasWorkspace(): boolean {
  return Boolean(sqlite.prepare("select 1 as present from workspaces limit 1").get());
}

export async function getAuthContext(): Promise<AuthContext | null> {
  const session = await auth();
  if (!session?.user?.id) return null;

  const rows = await db
    .select({
      userId: memberships.userId,
      workspaceId: workspaces.id,
      workspaceName: workspaces.name,
      role: memberships.role,
    })
    .from(memberships)
    .innerJoin(workspaces, eq(memberships.workspaceId, workspaces.id))
    .where(eq(memberships.userId, session.user.id))
    .limit(1);

  const membership = rows[0];
  if (!membership) return null;

  return {
    userId: membership.userId,
    name: session.user.name ?? "Teammate",
    email: session.user.email ?? "",
    workspaceId: membership.workspaceId,
    workspaceName: membership.workspaceName,
    role: membership.role,
  };
}

export async function requireAuthContext(): Promise<AuthContext> {
  const context = await getAuthContext();
  if (!context) throw new Error("You must be signed in.");
  return context;
}

export async function requireOwnerContext(): Promise<AuthContext> {
  const context = await requireAuthContext();
  if (context.role !== "OWNER") throw new Error("Only the workspace owner can do that.");
  return context;
}
