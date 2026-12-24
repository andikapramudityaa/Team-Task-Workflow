# TeamWork — Team Task & Workflow Management

A calm, focused web app for small teams to manage projects and move work through a clear workflow.

**Current milestone:** Phase 4 — Hardening complete. The full MVP is built: sign-in, first-run workspace setup, copy-link invites, member management, project CRUD, the responsive app shell, collapsible sidebar, and the five-column Kanban board with task CRUD, modal editing, drag/drop persistence, custom controls, loading/error states, and automated accessibility checks.

## Screenshots

| Sign in | Projects |
| --- | --- |
| ![Sign in screen](docs/screenshots/sign-in-light.png) | ![Projects page](docs/screenshots/projects-light.png) |
| **Kanban board** | **Task details (dark)** |
| ![Kanban board with workflow stages](docs/screenshots/board-light.png) | ![Task details modal in dark mode](docs/screenshots/task-modal-dark.png) |

## Stack

- Next.js 16 App Router + TypeScript
- Tailwind CSS v4 + shadcn/ui primitives (Base Nova)
- SQLite + Drizzle ORM + `better-sqlite3`
- Auth.js v5 Credentials provider (JWT sessions, bcrypt password hashes)
- `@dnd-kit` for keyboard-accessible drag and drop
- Vitest for unit/migration tests + Playwright for end-to-end flows
- Podman for building and running the app container

> Auth.js Credentials does not support adapter-backed database sessions. This app uses JWT sessions with bcrypt hashes stored in the `users` table; no Auth.js adapter tables are required.

## Run with Podman

### Option A — Podman Compose (recommended)

```bash
cp .env.example .env
# Edit .env and set a real AUTH_SECRET and owner credentials
podman-compose up --build -d
```

Open <http://localhost:3000> and sign in with the seeded owner credentials from `.env` (defaults: `owner@graven.dev` / `password123`).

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
  -e SEED_OWNER_EMAIL=owner@graven.dev \
  -e SEED_OWNER_PASSWORD=password123 \
  -e SEED_OWNER_NAME='Andika Pramuditya' \
  -e SEED_WORKSPACE_NAME='Graven' \
  localhost/team-workflow:dev
```

The entrypoint runs migrations, seeds the owner when `SEED_OWNER_EMAIL` is set (idempotent), then starts Next.js.

```bash
curl http://localhost:3000/api/health
podman logs -f team-workflow
podman stop team-workflow
```

### First-run without seeding

If you run the image with `SEED_OWNER_EMAIL` unset and an empty volume, `/` redirects to `/setup` so the first owner can create the Graven workspace through the UI. After that, onboarding is invite-only.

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
| `npm run test:e2e` | Playwright core + mobile + accessibility flow tests (run `npm run build` first; requires Chromium) |
| `npm run db:generate` | Generate a Drizzle migration from schema changes |
| `npm run db:migrate` | Apply migrations |
| `npm run db:seed` | Seed the owner workspace (skips if one exists) |
| `npm run db:setup` | Migrate + seed |
| `npm run db:backup` | Online SQLite backup via `better-sqlite3` |

### Implemented flows

- **First-run setup:** `/setup` creates the owner account and workspace, then signs in.
- **Sign in / sign out:** credentials with bcrypt hashes and JWT sessions.
- **Team:** owner creates one active copy-link invite (single use, 7-day expiry); new members sign up at `/invite/[token]`. Members can view the team list; only the owner manages invites.
- **Projects:** create, edit, and delete projects through modal dialogs; all workspace members can manage projects and tasks.
- **Board:** `/projects/[projectId]` shows the five fixed workflow columns (Backlog, To Do, In progress, In review, Done). Columns scroll horizontally on smaller screens.
- **Tasks:** create, edit, move, reorder, and delete tasks. Fields: title, description, status, priority (Low/Medium/High/Urgent), assignee (workspace members or unassigned), and optional due date. Task details open in a centered desktop modal or a full-screen mobile dialog.
- **Custom controls only:** status, priority, and assignee use custom listbox dropdowns; due dates use a custom calendar popover. No native `<select>` or browser date picker is used. Project actions and delete confirmations use custom menus and modal dialogs.
- **Board scroll:** workflow stages use fixed-width columns and a reusable custom horizontal scroll component (`HorizontalScrollArea`) with a draggable thumb, track paging, wheel/touch scrolling, and keyboard arrows/Home/End; the native scrollbar is hidden.
- **Hardening:** route-level loading skeletons for projects, team, and the board; error boundary and custom not-found pages; visible focus rings; reduced-motion-safe transitions; WCAG AA hover + destructive-text tokens; dismissible form alerts; closable toasts; axe accessibility scans for light and dark modes (no serious/critical violations).
- **Drag and drop:** `@dnd-kit` pointer and keyboard sensors with optimistic local updates and rollback + toast on server failure. Status can also be changed from the task modal as a keyboard-friendly fallback.
- **Sidebar:** desktop sidebar collapses to a 76 px icon rail and expands to 240 px; the preference persists in `localStorage` (`teamwork.sidebar-collapsed`).
- **Theme:** light/dark toggle powered by the pinned Enterprise Mod 2 tokens.

## Environment variables

| Variable | Required | Description |
|---|---|---|
| `AUTH_SECRET` | Yes | Auth.js secret; use a long random value (`openssl rand -base64 32`) |
| `AUTH_TRUST_HOST` | Container | Set to `true` when not behind Auth.js auto-detection |
| `APP_URL` | No | Public base URL for generated invite links (otherwise derived from request headers) |
| `DATABASE_URL` | No | SQLite URL. Local default `file:./data/app.db`; container `file:/data/app.db` |
| `SEED_OWNER_EMAIL` | No | Enables owner seeding when set. Default `owner@graven.dev` |
| `SEED_OWNER_PASSWORD` | No | Seeded owner password, min 8 chars. Default `password123` |
| `SEED_OWNER_NAME` | No | Seeded owner display name |
| `SEED_WORKSPACE_NAME` | No | Seeded workspace name. Default `Graven` |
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
src/app/(auth)/           setup, sign-in, invite acceptance
src/app/(app)/            protected shell, projects, project board, team + server actions
src/app/api/              Auth.js + health endpoints
src/components/board/     Kanban board, task cards, custom select/date picker, task modal
src/components/projects/  project cards + modal dialogs
src/components/team/      invite copy button
src/components/ui/        shadcn/ui primitives incl. custom select, popover, calendar
src/components/ui/        shadcn/ui primitives
src/components/layout/    collapsible app shell
src/db/                   Drizzle schema + SQLite client
src/lib/                  auth context/actions, validation, permissions, password, paths
drizzle/                  Generated SQL migrations
scripts/                  migrate / seed / backup / e2e-server scripts
tests/e2e/                Playwright flows, mobile layout, axe scans
Containerfile             Multi-stage Podman image build
compose.yaml              Podman Compose service + named volume
```

## Theme

Pinned **Enterprise Mod 2** tokens from tweakcn live in `src/app/globals.css`, with these recorded adjustments:

- Light primary is indigo `#4F46E5` (hover `#4338CA`) with `#F3F4F6` foreground; ring and sidebar accents follow the same indigo.
- In Review uses yellow `#CA8A04` in light mode and `#FACC15` in dark mode.
- Dark `primary-foreground`: `#0A0A0C` on `#8C71FF` (hover `#9C86FF`).
- Light `destructive`: `#DC2626` with `#F8FAFC` foreground (hover `#B91C1C`).
- Destructive text / menu text: `#DC2626` in light mode and `#FCA5A5` in dark mode for readable destructive actions on dark surfaces.

## License

MIT — see [LICENSE](LICENSE).
