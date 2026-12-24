"use server";

import { randomUUID } from "node:crypto";
import { AuthError } from "next-auth";
import { signIn } from "@/auth";
import { sqlite } from "@/db";
import type { AuthFormState } from "@/lib/form-state";
import { hashPassword } from "@/lib/password";
import { inviteAcceptSchema } from "@/lib/validation";

type InvitationRow = {
  id: string;
  workspace_id: string;
  expires_at: number;
  used_at: number | null;
};

export async function acceptInvite(
  token: string,
  _previousState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const parsed = inviteAcceptSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check your details." };
  }

  const passwordHash = await hashPassword(parsed.data.password);
  const now = Date.now();
  const userId = randomUUID();
  const membershipId = randomUUID();

  try {
    sqlite.transaction(() => {
      const invitation = sqlite
        .prepare("select id, workspace_id, expires_at, used_at from invitations where token = ?")
        .get(token) as InvitationRow | undefined;

      if (!invitation) throw new Error("INVITE_INVALID");
      if (invitation.used_at !== null) throw new Error("INVITE_USED");
      if (invitation.expires_at <= now) throw new Error("INVITE_EXPIRED");

      if (sqlite.prepare("select id from users where email = ?").get(parsed.data.email)) {
        throw new Error("EMAIL_EXISTS");
      }

      sqlite
        .prepare("insert into users (id, name, email, password_hash, created_at) values (?, ?, ?, ?, ?)")
        .run(userId, parsed.data.name, parsed.data.email, passwordHash, now);

      const claimed = sqlite
        .prepare("update invitations set used_at = ? where id = ? and used_at is null")
        .run(now, invitation.id);
      if (claimed.changes !== 1) throw new Error("INVITE_USED");

      sqlite
        .prepare(
          "insert into memberships (id, workspace_id, user_id, role, created_at) values (?, ?, ?, 'MEMBER', ?)",
        )
        .run(membershipId, invitation.workspace_id, userId, now);
    })();
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "INVITE_INVALID") return { error: "This invite link is invalid." };
      if (error.message === "INVITE_USED") return { error: "This invite link has already been used." };
      if (error.message === "INVITE_EXPIRED") return { error: "This invite link has expired. Ask the owner for a new one." };
      if (error.message === "EMAIL_EXISTS") {
        return { error: "An account with this email already exists. Sign in instead." };
      }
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
      return { error: "Account created, but automatic sign-in failed. Go to sign in." };
    }
    throw error;
  }
}
