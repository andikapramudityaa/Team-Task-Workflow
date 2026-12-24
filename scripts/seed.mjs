import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import Database from "better-sqlite3";
import { hashSync } from "bcryptjs";

const raw = (process.env.DATABASE_URL ?? process.env.APP_DB_PATH ?? "file:./data/app.db").trim();
const filePath = raw === ":memory:" ? raw : raw.startsWith("file:") ? raw.slice(5) : raw;
const dbPath = filePath === ":memory:" || path.isAbsolute(filePath) ? filePath : path.resolve(process.cwd(), filePath);

if (dbPath !== ":memory:") fs.mkdirSync(path.dirname(dbPath), { recursive: true });

const email = (process.env.SEED_OWNER_EMAIL ?? "owner@northstar.studio").trim().toLowerCase();
const password = process.env.SEED_OWNER_PASSWORD ?? "password123";
const name = (process.env.SEED_OWNER_NAME ?? "Andika Pramuditya").trim();
const workspaceName = (process.env.SEED_WORKSPACE_NAME ?? "Northstar Studio").trim();

if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("SEED_OWNER_EMAIL must be a valid email address.");
if (password.length < 8) throw new Error("SEED_OWNER_PASSWORD must be at least 8 characters.");
if (!name) throw new Error("SEED_OWNER_NAME is required.");
if (!workspaceName) throw new Error("SEED_WORKSPACE_NAME is required.");

const sqlite = new Database(dbPath);
sqlite.pragma("journal_mode = WAL");
sqlite.pragma("foreign_keys = ON");

const existingWorkspace = sqlite.prepare("select id from workspaces limit 1").get();
if (existingWorkspace) {
  sqlite.close();
  console.log("Seed skipped: a workspace already exists.");
  process.exit(0);
}

const now = Date.now();
const existingUser = sqlite.prepare("select id from users where email = ?").get(email);
const userId = existingUser?.id ?? randomUUID();
const workspaceId = randomUUID();
const membershipId = randomUUID();
const passwordHash = hashSync(password, 12);

const seed = sqlite.transaction(() => {
  if (existingUser) {
    sqlite.prepare("update users set name = ?, password_hash = ? where id = ?").run(name, passwordHash, userId);
  } else {
    sqlite
      .prepare("insert into users (id, name, email, password_hash, created_at) values (?, ?, ?, ?, ?)")
      .run(userId, name, email, passwordHash, now);
  }

  sqlite.prepare("insert into workspaces (id, name, created_at) values (?, ?, ?)").run(workspaceId, workspaceName, now);
  sqlite
    .prepare("insert into memberships (id, workspace_id, user_id, role, created_at) values (?, ?, ?, 'OWNER', ?)")
    .run(membershipId, workspaceId, userId, now);
});

seed();
sqlite.close();
console.log(`Seeded owner ${email} in workspace "${workspaceName}".`);
