import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";

const raw = (process.env.DATABASE_URL ?? process.env.APP_DB_PATH ?? "file:./data/app.db").trim();
const filePath = raw === ":memory:" ? raw : raw.startsWith("file:") ? raw.slice(5) : raw;
const dbPath = filePath === ":memory:" || path.isAbsolute(filePath) ? filePath : path.resolve(process.cwd(), filePath);

if (dbPath !== ":memory:") fs.mkdirSync(path.dirname(dbPath), { recursive: true });

const sqlite = new Database(dbPath);
sqlite.pragma("journal_mode = WAL");
sqlite.pragma("foreign_keys = ON");

migrate(drizzle(sqlite), { migrationsFolder: path.resolve(process.cwd(), "drizzle") });
sqlite.close();
console.log(`Migrations applied to ${dbPath}`);
