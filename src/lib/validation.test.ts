import { describe, expect, it } from "vitest";
import { signInSchema } from "@/lib/validation";

describe("signInSchema", () => {
  it("normalizes email casing and whitespace", () => {
    const parsed = signInSchema.parse({ email: "  Owner@Northstar.Studio ", password: "secret" });
    expect(parsed.email).toBe("owner@northstar.studio");
  });

  it("rejects invalid email and empty password", () => {
    expect(signInSchema.safeParse({ email: "not-an-email", password: "secret" }).success).toBe(false);
    expect(signInSchema.safeParse({ email: "owner@northstar.studio", password: "" }).success).toBe(false);
  });
});
