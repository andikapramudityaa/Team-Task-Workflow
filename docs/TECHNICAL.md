# Technical Documentation

Technical reference for **TeamWork — Team Task & Workflow Management**. For a plain-language overview and screenshots, see the [README](../README.md).

**Status:** Phase 4 — Hardening complete. Full MVP implemented.

## Architecture

TeamWork is a single full-stack Next.js application with no separate API service.

| Layer | Choice |
| --- | --- |
| App | Next.js 16 App Router + TypeScript, server components for reads, server actions/route handlers for writes |
| UI | Tailwind CSS v4 + shadcn/ui primitives (Base Nova) + Lucide icons |
| Drag and drop | `@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities` |
| Data | SQLite via Drizzle ORM + `better-sqlite3`; Drizzle Kit migrations |
| Auth | Auth.js v5 Credentials provider, JWT sessions, bcrypt password hashes |
| Runtime | Node.js runtime for auth, server actions, and database routes (not Edge) |
| Testing | Vitest (unit + migration) and Playwright (end-to-end, mobile, axe accessibility scans) |
| Packaging | Podman multi-stage `Containerfile` + `compose.yaml` |

### Auth note

Auth.js Credentials does not support adapter-backed database sessions, so the app uses JWT sessions and stores bcrypt password hashes in `users`. No Auth.js adapter/session tables are required.

### Deployment constraint

SQLite requires **one Node.js process with a persistent disk/volume** for the database file. The provided container mounts it at `/data/app.db`.

If the target environment is serverless or multi-instance, migrate the Drizzle schema to PostgreSQL before launch. The schema uses standard SQLite types and app-generated text IDs to keep that path straightforward.

## Design

### Theme

Pinned **Enterprise Mod 2** tokens from [tweakcn](https://tweakcn.com/themes/cmlva2weo000104jr85nt08re) live in `src/app/globals.css`.

- Fonts: **Inter** (UI), **Merriweather** (auth/brand headings), **JetBrains Mono** (IDs/technical metadata)
- Base radius: `1.4rem`; letter spacing: `-0.01em`; spacing base: `0.25rem`
- Light shadow: `0 4px 15px` at 15% black; dark shadow: `0 10px 25px` at 15% black

Recorded overrides and semantic additions:

- Light primary is indigo `#4F46E5` (hover `#4338CA`) with `#F3F4F6` foreground; ring and sidebar primary/ring follow the indigo.
- In Review uses yellow `#CA8A04` in light mode and `#FACC15` in dark mode.
- Dark `primary-foreground`: `#0A0A0C` on `#8C71FF` (hover `#9C86FF`).
- Light `destructive`: `#DC2626` with `#F8FAFC` foreground (hover `#B91C1C`).
- Destructive text/menu text: `#DC2626` in light mode and `#FCA5A5` in dark mode.

### Design decisions implemented

- Fixed five-stage workflow.
- Task editing uses a centered desktop modal and a full-screen mobile dialog.
- All form controls are custom: listbox dropdowns, a calendar-popover date picker, modal dialogs, action menus, and dialogs — no native `<select>`, browser date picker, or `window.confirm`/`alert`.
- Project action menu is sized so `Edit project` and `Delete project` stay single-line.
- Board stages use fixed-width columns (300 px mobile / 328 px desktop) inside a custom horizontal scroll area with a draggable thumb, track paging, keyboard arrows/Home/End, and hidden native scrollbar.
- Desktop sidebar collapses between 240 px and a 76 px icon rail; mobile uses the top bar + tab navigation.
- Branding: workspace is **Graven** and domains/emails use **graven.dev**.
- Accessibility targets WCAG AA; destructive and hover states have dedicated contrast-safe tokens.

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

The entrypoint runs migrations, seeds the owner when `SEED_OWNER_EMAIL` is set (idempotent; includes demo data unless `SEED_DEMO_DATA=false`), then starts Next.js.

```bash
curl http://localhost:3000/api/health
podman logs -f team-workflow
podman stop team-workflow
```

### First-run without seeding

If the image runs with `SEED_OWNER_EMAIL` unset and an empty volume, `/` redirects to `/setup` so the first owner can create the workspace through the UI. After that, onboarding is invite-only.

## Local development

Requires Node.js 24+.

```bash
npm install
cp .env.example .env.local
# Edit .env.local — at minimum set AUTH_SECRET
npm run db:setup
npm run dev
```

Open <http://localhost:3000>.

`npm run db:setup` creates the owner/workspace together with demo content: three demo members (`maya@graven.dev`, `liam@graven.dev`, `nina@graven.dev`, using `SEED_OWNER_PASSWORD`), the **Website Refresh** project, and 12 tasks across all five stages. Seeding is idempotent — rerunning adds only missing demo records. An existing workspace that already has its own projects or extra members is left untouched unless it already contains the demo project. Set `SEED_DEMO_DATA=false` to seed only the owner and workspace.

### Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start development server |
| `npm run build` / `npm start` | Production build and server |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript check |
| `npm test` | Vitest unit + migration tests |
| `npm run test:e2e` | Playwright flows, mobile layout, axe scans (build first; needs Chromium) |
| `npm run db:generate` | Generate a Drizzle migration from schema changes |
| `npm run db:migrate` | Apply migrations |
| `npm run db:seed` | Seed owner/workspace plus demo team, project, and tasks (idempotent) |
| `npm run db:setup` | Migrate + seed |
| `npm run db:backup` | Online SQLite backup via `better-sqlite3` |
| `npm run screenshots:showcase` | Capture light/dark board and build `docs/screenshots/board-light-dark.webp` |
| `npm run screenshots:demo` | Record the board walkthrough and build `docs/screenshots/demo.gif` |

## Feature implementation notes

- **Setup & auth:** `/setup` creates the owner account/workspace inside a transaction then signs in. `/sign-in` uses Auth.js Credentials with bcrypt hashes and a controlled email field that survives failed submissions. Form alerts are dismissible; toasts are closable.
- **Team & invites:** the owner can create one active copy-link invite at a time (single-use, 7-day expiry). Creating a new link retires the previous unused link. `/invite/[token]` validates the invite, creates a `MEMBER` account, marks the invite used, and signs the member in. Members can view the team list; only owners manage invites.
- **Projects:** create/edit/delete through modal dialogs; actions verify the signed-in user and scope operations to their workspace.
- **Board & tasks:** `/projects/[projectId]` loads tasks ordered by status and position. Task CRUD and moves are server actions with Zod validation; assignees must be workspace members. Moves update status/order in a transaction and reindex affected columns. The UI optimistically moves cards and rolls back with a toast on server failure.
- **Drag/drop:** `@dnd-kit` pointer + keyboard sensors; changing Status in the task modal is the explicit keyboard-friendly alternative.
- **Custom controls:** shadcn/Base UI Select for status/priority/assignee; popover + react-day-picker Calendar for due dates; custom alert-dismiss button; custom action menu.
- **Board scroll:** `src/components/ui/horizontal-scroll.tsx` wraps the stage row with a ResizeObserver-driven custom scrollbar, pointer-draggable thumb, track paging, keyboard scrolling, and accessible scroll-region labeling.
- **Sidebar:** collapsed state persists in `localStorage` under `teamwork.sidebar-collapsed`; implemented with `useSyncExternalStore` so SSR and hydration match.
- **States:** route loading skeletons for projects/team/board, app error boundary, global 404, project not-found, empty states, and server validation errors.

## Environment variables

| Variable | Required | Description |
| --- | --- | --- |
| `AUTH_SECRET` | Yes | Auth.js secret; use a long random value (`openssl rand -base64 32`) |
| `AUTH_TRUST_HOST` | Container | Set to `true` when not behind Auth.js auto-detection |
| `APP_URL` | No | Public base URL for generated invite links (otherwise derived from request headers) |
| `DATABASE_URL` | No | SQLite URL. Local default `file:./data/app.db`; container `file:/data/app.db` |
| `SEED_OWNER_EMAIL` | No | Enables owner seeding when set. Default `owner@graven.dev` |
| `SEED_OWNER_PASSWORD` | No | Seeded owner password, min 8 chars. Default `password123` |
| `SEED_OWNER_NAME` | No | Seeded owner display name |
| `SEED_WORKSPACE_NAME` | No | Seeded workspace name. Default `Graven` |
| `SEED_DEMO_DATA` | No | Seed demo members, project, and tasks. Default `true`; set `false` for owner/workspace only |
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

## Screenshots

Repository screenshots live in `docs/screenshots/`.

- `demo.gif` — README walkthrough: opens the seeded **Website Refresh** board, drags a task from Backlog to To Do, opens the task detail modal, and switches to dark mode (960×600, 12 fps).
- `board-light-dark.webp` — README showcase: the seeded **Website Refresh** Kanban board split diagonally between dark (top-left) and light (bottom-right).
- `board-light-raw.png`, `board-dark-raw.png` — raw 1440×960 captures at `deviceScaleFactor: 1` in light and dark themes (same page state, toggled without reload).
- `board-light.png`, `projects-light.png`, `sign-in-light.png`, `task-modal-dark.png` — earlier reference captures.

### Regenerating the demo GIF

Prerequisites: dependencies installed, Playwright Chromium (`npx playwright install chromium`), `ffmpeg`, ImageMagick (`magick`), and a production build.

```bash
npm run build
npm run screenshots:demo
```

The script (`scripts/capture-demo.mjs`) follows the same server lifecycle as the showcase capture: it uses an existing healthy server at `BASE_URL` (default `http://127.0.0.1:3400`) or provisions a temporary migrated/seeded database and `next start` server, then removes the temporary database when done. It signs in with the owner credentials, records a 1280×800 Playwright video starting on the projects page, adds a visible cursor overlay for clicks and drags, trims the blank lead-in, and encodes `docs/screenshots/demo.gif` (960×600, 12 fps, under 4 MB). `DEMO_NO_SERVER=1` requires an already-running server; `SHOWCASE_EMAIL`, `SHOWCASE_PASSWORD`, and `SHOWCASE_PROJECT` override the login and target project.

### Regenerating the board showcase

Prerequisites: dependencies installed, Playwright Chromium (`npx playwright install chromium`), ImageMagick 7 with WebP support (`magick`), and a production build.

```bash
npm run build
npm run screenshots:showcase
```

The script (`scripts/capture-showcase.mjs`) is self-contained by default:

1. If nothing answers at `BASE_URL` (default `http://127.0.0.1:3400`), it creates a temporary SQLite database, runs `scripts/migrate.mjs` and `scripts/seed.mjs`, starts `next start` on that port, and removes the temporary database when done. `data/app.db` is not touched.
2. It signs in as the seeded owner via `/sign-in`, locates the **Website Refresh** project from the projects list, and opens `/projects/<id>`.
3. It ensures the desktop sidebar is expanded, the board's horizontal scroll is at `0`, and the page is at the top. Transitions/animations are disabled and tooltips, toasts, focus rings, caret, and native scrollbars are hidden via injected CSS; the mouse is parked in a neutral corner.
4. It captures `board-light-raw.png`, clicks the sidebar theme toggle button (`Toggle light and dark mode`), waits for the `dark` class on `<html>`, and captures `board-dark-raw.png`.
5. It composites with ImageMagick: dark fills the polygon `(0,0) → (72%,0) → (48%,100%) → (0,100%)` (x = 1036.8 at the top, 691.2 at the bottom) over the light capture, draws a 2 px `#8c71ff` accent seam (dark-theme `--primary`) along the diagonal, and encodes WebP at the highest quality that stays under 250,000 bytes. Dimensions (1440×960) and file size are verified.

Configuration (environment variables):

| Variable | Default | Purpose |
| --- | --- | --- |
| `BASE_URL` | `http://127.0.0.1:3400` | Server to capture; an already-running healthy server there is reused |
| `SHOWCASE_NO_SERVER` | unset | Set `1` to fail instead of auto-starting a server |
| `SHOWCASE_EMAIL` | `SEED_OWNER_EMAIL` or `owner@graven.dev` | Login email |
| `SHOWCASE_PASSWORD` | `SEED_OWNER_PASSWORD` or `password123` | Login password |
| `SHOWCASE_PROJECT` | `Website Refresh` | Project to open |
| `SHOWCASE_EXPECTED_TASKS` | `12` | Expected task count badge (guards against unseeded servers) |

To capture against a server you started yourself (for example `npm run dev` on another port with a seeded temporary database):

```bash
DATABASE_URL=file:/tmp/teamwork-capture/app.db npm run db:migrate
DATABASE_URL=file:/tmp/teamwork-capture/app.db npm run db:seed
DATABASE_URL=file:/tmp/teamwork-capture/app.db AUTH_SECRET=local-capture-secret-at-least-32-chars AUTH_TRUST_HOST=true npm run dev -- -p 3400
# in another terminal
BASE_URL=http://127.0.0.1:3400 SHOWCASE_NO_SERVER=1 npm run screenshots:showcase
```

Use a non-default port (e.g. 3400) while the Playwright e2e suite is running, since e2e uses port 3300.

## Testing and accessibility

- `npm test` — 18 unit/migration tests across 7 files.
- `npm run test:e2e` — 6 Playwright flows: setup/sidebar/theme/project CRUD, invites/member join, single-use invite, task CRUD/drag/reload, member permissions, mobile layout.
- Accessibility: axe scans for setup, sign-in, team, projects, board, task modal, and dark mode; no serious/critical violations in tested views.

## Project layout

```text
src/app/(auth)/           setup, sign-in, invite acceptance
src/app/(app)/            protected shell, projects, project board, team + server actions
src/app/api/              Auth.js + health endpoints
src/components/auth/      auth layout, forms, brand panel
src/components/board/     board, task cards, custom select/date picker, task modal
src/components/projects/  project cards + modal dialogs
src/components/team/      invite copy button
src/components/ui/        shadcn/ui primitives incl. custom select, popover, calendar, scroll, alert
src/components/layout/    collapsible app shell
src/db/                   Drizzle schema + SQLite client
src/lib/                  auth context/actions, validation, permissions, password, paths, task helpers
drizzle/                  Generated SQL migrations
scripts/                  migrate / seed / backup / e2e-server scripts
tests/e2e/                Playwright flows, mobile layout, axe scans
docs/                     Technical docs + screenshots
Containerfile             Multi-stage Podman image build
compose.yaml              Podman Compose service + named volume
```

## License

MIT — see [LICENSE](../LICENSE).
