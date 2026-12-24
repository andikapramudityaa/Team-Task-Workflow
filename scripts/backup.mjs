import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";

const raw = (process.env.DATABASE_URL ?? process.env.APP_DB_PATH ?? "file:./data/app.db").trim();
const filePath = raw === ":memory:" ? null : raw.startsWith("file:") ? raw.slice(5) : raw;
if (!filePath) throw new Error("Cannot back up an in-memory database.");
const dbPath = path.isAbsolute(filePath) ? filePath : path.resolve(process.cwd(), filePath);

const stamp = new Date().toISOString().replace(/[:.]/g, "-");
const destination = process.env.BACKUP_DESTINATION
  ? path.resolve(process.env.BACKUP_DESTINATION)
  : path.join(path.dirname(dbPath), "backups", `app-${stamp}.db`);

fs.mkdirSync(path.dirname(destination), { recursive: true });
const sqlite = new Database(dbPath, { readonly: true });
await sqlite.backup(destination);
sqlite.close();
console.log(`Backup written to ${destination}`);
