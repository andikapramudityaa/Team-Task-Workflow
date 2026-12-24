import { describe, expect, it } from "vitest";
import { canManageProjectsAndTasks, canManageWorkspace, isOwner } from "@/lib/permissions";

describe("role permissions", () => {
  it("grants workspace management to owners only", () => {
    expect(isOwner("OWNER")).toBe(true);
    expect(isOwner("MEMBER")).toBe(false);
    expect(canManageWorkspace("OWNER")).toBe(true);
    expect(canManageWorkspace("MEMBER")).toBe(false);
  });

  it("allows all members to manage projects and tasks", () => {
    expect(canManageProjectsAndTasks("OWNER")).toBe(true);
    expect(canManageProjectsAndTasks("MEMBER")).toBe(true);
  });
});
