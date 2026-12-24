import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import * as schema from "@/db/schema";
import { resolveDbPath } from "@/lib/db-path";

function createConnection() {
  const dbPath = resolveDbPath();
  if (dbPath !== ":memory:") {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }
  const sqlite = new Database(dbPath);
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("foreign_keys = ON");
  return { sqlite, db: drizzle(sqlite, { schema }) };
}

type Connection = ReturnType<typeof createConnection>;

const globalForDb = globalThis as unknown as { __teamWorkflowDb?: Connection };

export const { sqlite, db } = globalForDb.__teamWorkflowDb ?? createConnection();

if (process.env.NODE_ENV !== "production") {
  globalForDb.__teamWorkflowDb = globalForDb.__teamWorkflowDb ?? { sqlite, db };
}
