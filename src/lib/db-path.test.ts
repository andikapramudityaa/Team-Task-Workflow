import path from "node:path";
import { describe, expect, it } from "vitest";
import { resolveDbPath, resolveDbUrl } from "@/lib/db-path";

describe("db path resolution", () => {
  it("resolves relative file URLs against cwd", () => {
    expect(resolveDbPath("file:./data/app.db")).toBe(path.resolve(process.cwd(), "data/app.db"));
  });

  it("keeps absolute paths and in-memory databases", () => {
    expect(resolveDbPath("/data/app.db")).toBe("/data/app.db");
    expect(resolveDbPath(":memory:")).toBe(":memory:");
    expect(resolveDbUrl("/data/app.db")).toBe("file:/data/app.db");
  });
});
