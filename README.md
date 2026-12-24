# TeamWork — Team Task & Workflow Management

A calm, focused web app for small teams to manage projects and move work through a clear workflow.

**Current milestone:** Phase 1 — Foundation. The app shell, theme, SQLite database, migrations, owner seed, and credential sign-in are ready. Project CRUD, invites, and the Kanban board land in later phases.

## Stack

- Next.js 16 App Router + TypeScript
- Tailwind CSS v4 + shadcn/ui primitives (Base Nova)
- SQLite + Drizzle ORM + `better-sqlite3`
- Auth.js v5 Credentials provider (JWT sessions, bcrypt password hashes)
- Vitest for unit and migration tests
- Podman for building and running the app container

> Auth.js Credentials does not support adapter-backed database sessions. This app uses JWT sessions with bcrypt hashes stored in the `users` table; no Auth.js adapter tables are required.

## Run with Podman

### Option A — Podman Compose (recommended)

```bash
cp .env.example .env
# Edit .env and set a real AUTH_SECRET and owner credentials
podman-compose up --build -d
```

Open <http://localhost:3000> and sign in with the seeded owner credentials from `.env` (defaults: `owner@northstar.studio` / `password123`).

```bash
podman-compose logs -f app   # follow logs
podman-compose down          # stop (data stays in the named volume)
```

SQLite data lives in the `team-workflow-data` named volume mounted at `/data`.

### Option B — Plain Podman

```bash
podman build -t localhost/team-workflow:dev .
podman volume create team-workflow-data

podman run -d --name team-workflow \
  -p 3000:3000 \
  -v team-workflow-data:/data:U \
  -e AUTH_SECRET='replace-with-a-long-random-secret-at-least-32-chars' \
  -e AUTH_TRUST_HOST=true \
  -e DATABASE_URL=file:/data/app.db \
  -e SEED_OWNER_EMAIL=owner@northstar.studio \
  -e SEED_OWNER_PASSWORD=password123 \
  -e SEED_OWNER_NAME='Andika Pramuditya' \
  -e SEED_WORKSPACE_NAME='Northstar Studio' \
  localhost/team-workflow:dev
```

The entrypoint runs migrations, seeds the owner when `SEED_OWNER_EMAIL` is set (idempotent), then starts Next.js.

```bash
curl http://localhost:3000/api/health
podman logs -f team-workflow
podman stop team-workflow
```

## Local development (optional)

Requires Node.js 24+.

```bash
npm install
cp .env.example .env.local
# Edit .env.local — at minimum set AUTH_SECRET
npm run db:setup
npm run dev
```

Open <http://localhost:3000>.

### Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` / `npm start` | Production build and server |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript check |
| `npm test` | Vitest unit + migration tests |
| `npm run db:generate` | Generate a Drizzle migration from schema changes |
| `npm run db:migrate` | Apply migrations |
| `npm run db:seed` | Seed the owner workspace (skips if one exists) |
| `npm run db:setup` | Migrate + seed |
| `npm run db:backup` | Online SQLite backup via `better-sqlite3` |

## Environment variables

| Variable | Required | Description |
|---|---|---|
| `AUTH_SECRET` | Yes | Auth.js secret; use a long random value (`openssl rand -base64 32`) |
| `AUTH_TRUST_HOST` | Container | Set to `true` when not behind Auth.js auto-detection |
| `DATABASE_URL` | No | SQLite URL. Local default `file:./data/app.db`; container `file:/data/app.db` |
| `SEED_OWNER_EMAIL` | No | Enables owner seeding when set. Default `owner@northstar.studio` |
| `SEED_OWNER_PASSWORD` | No | Seeded owner password, min 8 chars. Default `password123` |
| `SEED_OWNER_NAME` | No | Seeded owner display name |
| `SEED_WORKSPACE_NAME` | No | Seeded workspace name |
| `BACKUP_DESTINATION` | No | Override the backup file path |

## Backups

SQLite runs in WAL mode with foreign keys enabled. Use the online backup script rather than copying the database file mid-write:

```bash
# Local
npm run db:backup

# Container (writes under /data/backups by default)
podman exec team-workflow node scripts/backup.mjs
```

To restore, stop the app, copy a backup file over the SQLite database file, and start the app again.

## Project layout

```text
src/app/(auth)/sign-in/   Sign-in route
src/app/(app)/            Protected app shell + projects/team placeholders
src/app/api/              Auth.js + health endpoints
src/components/           shadcn/ui primitives, auth, layout, theme
src/db/                   Drizzle schema + SQLite client
src/lib/                  auth helpers, validation, permissions, password, paths
drizzle/                  Generated SQL migrations
scripts/                  migrate / seed / backup scripts
Containerfile             Multi-stage Podman image build
compose.yaml              Podman Compose service + named volume
```

## Theme

Pinned **Enterprise Mod 2** tokens from tweakcn live in `src/app/globals.css`, including the two Phase 0 contrast overrides:

- Dark `primary-foreground`: `#0A0A0C` on `#8C71FF`
- Light `destructive`: `#DC2626` with `#F8FAFC` foreground

## License

MIT — see [LICENSE](LICENSE).
