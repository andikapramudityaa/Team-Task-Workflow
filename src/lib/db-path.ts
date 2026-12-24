import path from "node:path";

export const DEFAULT_DB_URL = "file:./data/app.db";

/**
 * Resolve a SQLite URL/path from DATABASE_URL or APP_DB_PATH.
 * Accepts "file:./data/app.db", "./data/app.db", or ":memory:".
 */
export function resolveDbPath(raw: string | undefined = process.env.DATABASE_URL ?? process.env.APP_DB_PATH ?? DEFAULT_DB_URL): string {
  const value = raw.trim();
  if (value === ":memory:") return value;
  const filePath = value.startsWith("file:") ? value.slice("file:".length) : value;
  return path.isAbsolute(filePath)
    ? filePath
    : path.resolve(/* turbopackIgnore: true */ process.cwd(), filePath);
}

/** Returns a SQLite connection URL for tools that expect a URL. */
export function resolveDbUrl(raw: string | undefined = process.env.DATABASE_URL ?? process.env.APP_DB_PATH ?? DEFAULT_DB_URL): string {
  const filePath = resolveDbPath(raw);
  return filePath === ":memory:" ? "file::memory:" : `file:${filePath}`;
}
