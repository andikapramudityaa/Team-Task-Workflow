import { describe, expect, it } from "vitest";
import { isInviteActive } from "@/lib/invites";

describe("isInviteActive", () => {
  const future = new Date(Date.now() + 60_000);
  const past = new Date(Date.now() - 60_000);

  it("accepts an unused, unexpired invite", () => {
    expect(isInviteActive({ usedAt: null, expiresAt: future })).toBe(true);
  });

  it("rejects missing, used, and expired invites", () => {
    expect(isInviteActive(undefined)).toBe(false);
    expect(isInviteActive({ usedAt: new Date(), expiresAt: future })).toBe(false);
    expect(isInviteActive({ usedAt: null, expiresAt: past })).toBe(false);
  });
});
