export function isInviteActive(invite: { usedAt: Date | null; expiresAt: Date } | undefined): boolean {
  if (!invite) return false;
  return invite.usedAt === null && invite.expiresAt.getTime() > Date.now();
}
