import { describe, expect, it } from "vitest";
import { ownerSetupSchema, projectSchema, signInSchema } from "@/lib/validation";

describe("signInSchema", () => {
  it("normalizes email casing and whitespace", () => {
    const parsed = signInSchema.parse({ email: "  Owner@Graven.dev ", password: "secret" });
    expect(parsed.email).toBe("owner@graven.dev");
  });

  it("rejects invalid email and empty password", () => {
    expect(signInSchema.safeParse({ email: "not-an-email", password: "secret" }).success).toBe(false);
    expect(signInSchema.safeParse({ email: "owner@graven.dev", password: "" }).success).toBe(false);
  });
});

describe("ownerSetupSchema", () => {
  it("requires a workspace name and an 8+ character password", () => {
    const base = {
      name: "Andika",
      email: "Owner@Graven.dev",
      password: "password123",
      workspaceName: "Graven",
    };
    expect(ownerSetupSchema.parse(base)).toMatchObject({ email: "owner@graven.dev" });
    expect(ownerSetupSchema.safeParse({ ...base, workspaceName: " " }).success).toBe(false);
    expect(ownerSetupSchema.safeParse({ ...base, password: "short" }).success).toBe(false);
  });
});

describe("projectSchema", () => {
  it("trims fields and turns an empty description into null", () => {
    expect(projectSchema.parse({ name: "  Website Refresh  ", description: "  " })).toEqual({
      name: "Website Refresh",
      description: null,
    });
  });

  it("rejects an empty name or oversized description", () => {
    expect(projectSchema.safeParse({ name: " ", description: "" }).success).toBe(false);
    expect(projectSchema.safeParse({ name: "Site", description: "x".repeat(281) }).success).toBe(false);
  });
});
