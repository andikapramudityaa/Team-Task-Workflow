import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { afterEach, describe, expect, it } from "vitest";

const tempDirs: string[] = [];

function createMigratedDb() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "team-workflow-test-"));
  tempDirs.push(dir);
  const sqlite = new Database(path.join(dir, "test.db"));
  sqlite.pragma("foreign_keys = ON");
  migrate(drizzle(sqlite), { migrationsFolder: path.resolve(process.cwd(), "drizzle") });
  return sqlite;
}

afterEach(() => {
  for (const dir of tempDirs.splice(0)) fs.rmSync(dir, { recursive: true, force: true });
});

describe("database migration", () => {
  it("enforces enum checks and cascades workspace deletes", () => {
    const sqlite = createMigratedDb();
    const now = Date.now();

    sqlite
      .prepare("insert into users (id, name, email, password_hash, created_at) values (?, ?, ?, ?, ?)")
      .run("u1", "Owner", "owner@example.com", "hash", now);
    sqlite.prepare("insert into workspaces (id, name, created_at) values (?, ?, ?)").run("w1", "Workspace", now);

    expect(() =>
      sqlite
        .prepare("insert into memberships (id, workspace_id, user_id, role, created_at) values (?, ?, ?, ?, ?)")
        .run("m-bad", "w1", "u1", "ADMIN", now),
    ).toThrow(/CHECK constraint failed/);

    sqlite
      .prepare("insert into memberships (id, workspace_id, user_id, role, created_at) values (?, ?, ?, ?, ?)")
      .run("m1", "w1", "u1", "OWNER", now);
    sqlite
      .prepare("insert into projects (id, workspace_id, name, created_at, updated_at) values (?, ?, ?, ?, ?)")
      .run("p1", "w1", "Website Refresh", now, now);

    expect(() =>
      sqlite
        .prepare(
          "insert into tasks (id, project_id, title, status, priority, position, created_at, updated_at) values (?, ?, ?, ?, ?, ?, ?, ?)",
        )
        .run("t-bad", "p1", "Bad status", "BLOCKED", "HIGH", 0, now, now),
    ).toThrow(/CHECK constraint failed/);

    sqlite
      .prepare(
        "insert into tasks (id, project_id, title, status, priority, position, created_at, updated_at) values (?, ?, ?, ?, ?, ?, ?, ?)",
      )
      .run("t1", "p1", "Refine onboarding", "IN_PROGRESS", "HIGH", 0, now, now);

    sqlite.prepare("delete from workspaces where id = ?").run("w1");

    expect(sqlite.prepare("select count(*) as count from memberships").get()).toEqual({ count: 0 });
    expect(sqlite.prepare("select count(*) as count from projects").get()).toEqual({ count: 0 });
    expect(sqlite.prepare("select count(*) as count from tasks").get()).toEqual({ count: 0 });
    sqlite.close();
  });
});
