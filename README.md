# TeamWork — Team Task & Workflow Management

A calm, focused web app that helps small teams organize projects, assign work, and move tasks from idea to done.

## Screenshots

| Sign in | Projects |
| --- | --- |
| ![Sign in screen](docs/screenshots/sign-in-light.png) | ![Projects page](docs/screenshots/projects-light.png) |
| **Kanban board** | **Task details (dark)** |
| ![Kanban board with workflow stages](docs/screenshots/board-light.png) | ![Task details modal in dark mode](docs/screenshots/task-modal-dark.png) |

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

Set your own credentials and `AUTH_SECRET` in `.env` before using it for real work. To stop the app, run `podman-compose down`.

## Documentation

- **[Technical documentation](docs/TECHNICAL.md)** — setup, architecture, data, testing, environment variables, backups, design system, and Penpot design source.
- **[Project plan](PLAN.md)** — scope, decisions, delivery phases, and acceptance criteria.
- **[MIT License](LICENSE)**
