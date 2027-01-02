# TeamWork — Team Task & Workflow Management

A calm, focused web app that helps small teams organize projects, assign work, and move tasks from idea to done.

## Demo

![Animated demo: opening the Website Refresh project board, dragging a task to To Do, opening a task detail modal, and switching to dark mode](docs/screenshots/demo.gif)

A 15-second walkthrough of the seeded **Website Refresh** board — drag a task between stages, open task details, and switch to dark mode. To regenerate it, build the app and run `npm run screenshots:demo` (needs Playwright Chromium, `ffmpeg`, and ImageMagick).

## Screenshots

| Sign in | Projects |
| --- | --- |
| ![Sign in screen](docs/screenshots/sign-in-light.png) | ![Projects page](docs/screenshots/projects-light.png) |
| **Kanban board (light & dark)** | **Task details (dark)** |
| ![Kanban board with workflow stages in light and dark mode](docs/screenshots/board-light-dark.webp) | ![Task details modal in dark mode](docs/screenshots/task-modal-dark.png) |

The Kanban showcase is captured from the seeded **Website Refresh** demo board. To regenerate it, build the app and run:

```bash
npm run build
npm run screenshots:showcase
```

This needs Playwright Chromium (`npx playwright install chromium`) and ImageMagick with WebP support (`magick`). The script provisions a temporary database (migrate + seed), starts the app on port 3400 when nothing is already running there, captures light and dark raw screenshots under `docs/screenshots/`, and writes `docs/screenshots/board-light-dark.webp` (1440×960, under 250 KB). Set `BASE_URL` to reuse an already-running seeded server, or see [Technical documentation](docs/TECHNICAL.md#screenshots) for options.

## What it does

- **One shared workspace** for the team, with simple Owner and Member roles.
- **Invite-only access** — the owner shares a single-use link; teammates create an account and join.
- **Projects** that open into a focused Kanban board.
- **Five clear stages** — Backlog, To Do, In progress, In review, and Done.
- **Tasks with context** — priority, assignee, due date, and description.
- **Drag and drop**, or open a task to move it between stages.
- **Light and dark mode**, plus a desktop sidebar that collapses when you need more room.
- Works on desktop and mobile browsers.

## Try it

Requirements: Podman and `podman-compose`.

```bash
cp .env.example .env
podman-compose up --build -d
```

Open <http://localhost:3000>.

Default owner login:

- Email: `owner@graven.dev`
- Password: `password123`

`npm run db:setup` also seeds a demo team (`maya@graven.dev`, `liam@graven.dev`, `nina@graven.dev`, same password) and the **Website Refresh** project with 12 tasks shown in the board screenshots. Set `SEED_DEMO_DATA=false` to seed only the owner and workspace.

Set your own credentials and `AUTH_SECRET` in `.env` before using it for real work. To stop the app, run `podman-compose down`.

## Documentation

- **[Technical documentation](docs/TECHNICAL.md)** — setup, architecture, data, testing, environment variables, backups, and design system.
- **[Project plan](PLAN.md)** — scope, decisions, delivery phases, and acceptance criteria.
- **[MIT License](LICENSE)**
