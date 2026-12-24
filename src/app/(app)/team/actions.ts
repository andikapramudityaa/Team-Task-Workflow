"use server";

import { randomBytes, randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { sqlite } from "@/db";
import { requireOwnerContext } from "@/lib/auth-context";

const INVITE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export async function createInviteAction() {
  const context = await requireOwnerContext();
  const now = Date.now();
  const expiresAt = now + INVITE_TTL_MS;
  const token = `gr_${randomBytes(18).toString("base64url")}`;

  sqlite.transaction(() => {
    // One active link at a time: creating a new link retires the previous unused ones.
    sqlite
      .prepare("update invitations set used_at = ? where workspace_id = ? and used_at is null")
      .run(now, context.workspaceId);
    sqlite
      .prepare(
        "insert into invitations (id, workspace_id, token, created_by_id, expires_at, created_at) values (?, ?, ?, ?, ?, ?)",
      )
      .run(randomUUID(), context.workspaceId, token, context.userId, expiresAt, now);
  })();

  revalidatePath("/team");
}
