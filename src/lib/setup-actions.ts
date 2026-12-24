"use server";

import { randomUUID } from "node:crypto";
import { AuthError } from "next-auth";
import { signIn } from "@/auth";
import { sqlite } from "@/db";
import type { AuthFormState } from "@/lib/form-state";
import { hashPassword } from "@/lib/password";
import { ownerSetupSchema } from "@/lib/validation";

export async function setupOwner(_previousState: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const parsed = ownerSetupSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
    workspaceName: formData.get("workspaceName"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check your details." };
  }

  const passwordHash = await hashPassword(parsed.data.password);
  const now = Date.now();
  const userId = randomUUID();
  const workspaceId = randomUUID();
  const membershipId = randomUUID();

  try {
    sqlite.transaction(() => {
      if (sqlite.prepare("select id from workspaces limit 1").get()) {
        throw new Error("WORKSPACE_EXISTS");
      }
      if (sqlite.prepare("select id from users where email = ?").get(parsed.data.email)) {
        throw new Error("EMAIL_EXISTS");
      }

      sqlite
        .prepare("insert into users (id, name, email, password_hash, created_at) values (?, ?, ?, ?, ?)")
        .run(userId, parsed.data.name, parsed.data.email, passwordHash, now);
      sqlite
        .prepare("insert into workspaces (id, name, created_at) values (?, ?, ?)")
        .run(workspaceId, parsed.data.workspaceName, now);
      sqlite
        .prepare(
          "insert into memberships (id, workspace_id, user_id, role, created_at) values (?, ?, ?, 'OWNER', ?)",
        )
        .run(membershipId, workspaceId, userId, now);
    })();
  } catch (error) {
    if (error instanceof Error && error.message === "WORKSPACE_EXISTS") {
      return { error: "A workspace already exists. Sign in instead." };
    }
    if (error instanceof Error && error.message === "EMAIL_EXISTS") {
      return { error: "An account with this email already exists. Sign in instead." };
    }
    throw error;
  }

  try {
    await signIn("credentials", {
      email: parsed.data.email,
      password: parsed.data.password,
      redirectTo: "/projects",
    });
    return { ok: true };
  } catch (error) {
    if (error instanceof AuthError) {
      return { error: "Workspace created, but automatic sign-in failed. Go to sign in." };
    }
    throw error;
  }
}
