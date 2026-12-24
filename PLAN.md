# Team Task & Workflow Management — Project Plan

> **Status:** Phase 4 hardening built — ready for final review · 2026-12-24
>
> **Delivery rule:** design in Penpot first, get the design approved, then build. No application code starts before the Phase 0 gate is signed off.

## 1. Goal

A simple web app where a small team can organize projects and move shared tasks through a clear workflow.

**MVP outcome:** an owner creates the team workspace and invites members; members create projects and tasks, assign them, and drag them across a Kanban workflow that persists across reloads.

## 2. MVP scope

### In scope

- **Team workspace:** one shared workspace per deployment, with `Owner` and `Member` roles.
- **Invite-only onboarding:** the owner creates a copy-link invite; a new member signs up through that link and joins the workspace.
- **Projects:** list, create, edit, and delete projects with a name and optional description.
- **Kanban board:** five fixed columns: `Backlog`, `To Do`, `In Progress`, `In Review`, `Done`.
- **Tasks:** create, open in a detail modal, edit, delete, drag between columns, and reorder within a column.
  - Fields: title, description, status, priority (`Low`, `Medium`, `High`, `Urgent`), assignee, due date.
- **Team page:** view members and roles; the owner manages invite links.
- **Theming:** light and dark mode using the supplied shadcn/ui theme.
- **Responsive web:** desktop-first design, usable on mobile; no native app.
- **Baseline quality:** empty, loading, error, and validation states; keyboard-accessible core flow.

### Out of scope for MVP

Custom workflows/workflow builder, comments, attachments, activity history, notifications, email delivery, real-time collaboration, subtasks, dependencies, filters/search, reports, time tracking, multi-workspace switching, SSO, audit logs, and native apps.

## 3. Confirmed decisions

| Topic | Decision | Note |
|---|---|---|
| Workflow | Fixed five statuses above | Custom per-project columns can wait for v1.1 |
| Roles | `Owner` and `Member` | Add `Admin` / `Viewer` later if needed |
| Membership | One workspace per deployment; invite-only sign-up after first-run owner setup | Multiple workspaces would add a switcher and more permissions complexity |
| Invites | Copy-link, single-use, 7-day expiry; no email sending | Email invites require an email provider |
| Collaboration extras | No comments, attachments, or notifications in MVP | Add after the core board works |
| Scope of editing | All members can manage projects and tasks; only the owner manages members, invites, and workspace settings | Per-project permissions can come later |
| Stack | Next.js App Router + TypeScript, SQLite + Drizzle ORM + `better-sqlite3`, shadcn/ui, Auth.js credentials, `@dnd-kit` | Single Node.js instance with persistent disk; no separate API service |
| Theme typography | Inter for UI; Merriweather only for auth/brand headings; JetBrains Mono for IDs/short technical metadata | If serif is unwanted, drop it from auth headings |

## 4. Phase 0 — Penpot design (approval gate)

Design source of truth: the **`Team Workflow`** file in Penpot: <https://design.penpot.app/?screen=workspace&file-id=e7772416-37f3-8062-8009-24ce459558a9>. Components and tokens must map cleanly to shadcn/ui so design and implementation do not drift.

### Theme

Use the **Enterprise Mod 2** theme from tweakcn:

<https://tweakcn.com/themes/cmlva2weo000104jr85nt08re>

- Snapshot the theme tokens into the repo at build time; do not fetch the live URL at runtime.
- Use the full exported shadcn/ui variable set; the table below shows the main roles for design review.
- Theme settings: sans **Inter**, serif **Merriweather**, mono **JetBrains Mono**, base radius **`1.4rem`**, letter-spacing **`-0.01em`**, spacing **`0.25rem`**.
- Shadows: light `0 4px 15px` at 15% black; dark `0 10px 25px` at 15% black.
- Phase 0 contrast overrides: dark `primary-foreground` is `#0A0A0C` on `#8C71FF` (5.58:1); light `destructive` is `#DC2626` with `#F8FAFC` (4.62:1). These are deliberate, recorded deviations from the raw tweakcn export.

| Role | Light | Dark |
|---|---|---|
| background | `#fdfdff` | `#0a0a0c` |
| foreground | `#0d0d12` | `#f8f8fc` |
| card | `#ffffff` | `#121216` |
| primary / primary-foreground | `#4F46E5` / `#F3F4F6` | `#8C71FF` / `#0A0A0C` |
| secondary / secondary-foreground | `#edebff` / `#483d8b` | `#1e1b3a` / `#d4ccff` |
| muted / muted-foreground | `#f1f1f8` / `#62627a` | `#1a1a24` / `#a1a1b5` |
| accent / accent-foreground | `#f0f2ff` / `#6b46ff` | `#252445` / `#c7b8ff` |
| destructive / destructive-foreground | `#DC2626` / `#F8FAFC` | `#7F1D1D` / `#F8FAFC` |
| border / input | `#e2e2ee` | `#2a2a35` |
| ring | `#4F46E5` | `#8c71ff` |
| sidebar / sidebar-foreground | `#fdfdff` / `#0d0d12` | `#111115` / `#e4e4e7` |
| sidebar-accent / sidebar-accent-foreground | `#f0f2ff` / `#6b46ff` | `#1e1b3a` / `#d4ccff` |

Contrast checked against WCAG AA during design; failures are resolved with recorded overrides, never silent changes.

### Penpot file structure

1. **`00 Foundations`** — light/dark color swatches, typography scale, spacing, radius, shadows, focus ring.
2. **`01 Components`** — shadcn-aligned components with default/hover/focus/disabled/error states, in light and dark:
   - primitives: Button, Input, Textarea, Select, Badge, Avatar, Card, Tabs, Dialog, DropdownMenu, Tooltip, Toast, Skeleton;
   - product components: AppSidebar, PageHeader, ProjectCard, BoardColumn, TaskCard, TaskForm, InviteLinkBox, EmptyState.
3. **`02 Screens & flows`** — desktop `1440px` and mobile `390px` frames for:
   - first-run owner setup and sign in;
   - invite acceptance / member sign up;
   - projects home;
   - Kanban board (the primary screen);
   - task detail modal, centered on desktop and full-screen sheet-style on mobile (view/edit, delete confirmation, validation/error states);
   - team page and invite-link management.
4. **`03 Handoff`** — flow links, responsive behavior notes, interaction notes, and final token/component mapping.

### Core flow to show in the design

**Owner:** first-run setup → projects home → create project → create/assign task → board persists.  
**Member:** open invite link → sign up → join workspace → open project → move task across columns → edit task in modal.  
**Owner:** team page → create/copy invite link; member list reflects the joined member.

### Post-review amendments

- **Branding:** use **graven.dev** — workspace name `Graven`, emails on `@graven.dev`, invite links on `graven.dev`.
- **Desktop sidebar:** collapsible to a 76 px icon rail and expandable to 240 px; toggle in the sidebar header and persist the preference locally. Mobile keeps the top bar + tab navigation.
- **Board stages:** wider fixed-width stage columns with a custom horizontal scrollbar instead of squeezing all five into the viewport.
- **Light theme accent:** primary buttons use indigo `#4F46E5` (hover `#4338CA`); `In review` uses yellow `#CA8A04` light / `#FACC15` dark.
- **Project actions:** custom action menu sized so `Edit project` and `Delete project` stay single-line with generous targets; destructive menu text uses `#DC2626` light / `#FCA5A5` dark for contrast.
- **Alerts:** form error alerts are dismissible, and toast alerts include close buttons.

### Phase 0 exit criteria

- All screens above exist for light and dark mode, using the exact theme tokens.
- Every component has the required states, and board/task states include empty, loading, error, and validation.
- Primary flow is clickable from Penpot prototype links (or clearly annotated if prototyping is limited).
- Desktop and mobile layouts are both reviewed; interactive targets and focus states are specified.
- Reviewer signs off on the Penpot file. Only then does Phase 1 start.

## 5. Build architecture (after design approval)

### Stack

- **App:** Next.js (App Router) + TypeScript, server components for reads, server actions/route handlers for writes.
- **UI:** Tailwind CSS + shadcn/ui + Lucide icons; `@dnd-kit` for keyboard-accessible drag and drop. No second UI kit.
- **Data:** SQLite via Drizzle ORM + `better-sqlite3`; Drizzle Kit for schema migrations. Enable WAL mode and foreign keys. No database service is needed for local development.
- **Runtime:** Node.js runtime for auth, server actions, and database routes — not Edge runtime, because `better-sqlite3` is a native module.
- **Deployment constraint:** one Node.js process with a persistent disk/volume for the SQLite file. If serverless or multi-instance hosting is required, migrate the Drizzle schema to Postgres before launch.
- **Auth:** Auth.js Credentials provider with bcrypt password hashes. Auth.js requires JWT sessions for Credentials, so no database sessions or adapter tables are used.
- **Validation:** Zod on every mutation; permissions enforced server-side on every read/write.
- **Testing:** Vitest for logic, validation, and migration tests; Playwright for core end-to-end flows.
- **Runtime packaging:** Podman multi-stage `Containerfile` + `compose.yaml`; single Node.js service with a persistent SQLite volume at `/data`, entrypoint migrations, and idempotent owner seeding.

### Theme implementation

- Put the tweakcn snapshot variables in `app/globals.css` and use the shadcn/ui convention (`.dark` class, `--radius`, Tailwind theme mapping).
- Generate primitives with the shadcn/ui CLI and adjust only where a design-approved product component needs it.
- Verify the theme in both modes against the Penpot file before building product screens.

### Proposed code shape

```text
app/(auth)/...          sign in, invite acceptance, first-run setup
app/(app)/...           projects, project board, team
components/ui/          shadcn/ui primitives
components/board/       board columns, drag/drop, task cards
components/tasks/       task form and detail modal
components/layout/      sidebar, header, shell
lib/                    auth, database client, permissions, validation
db/schema.ts            Drizzle tables and relations
db/migrations/          generated SQL migrations
drizzle.config.ts       Drizzle Kit config
tests/e2e/              Playwright core flows
```

### Data model

| Model | Essential fields |
|---|---|
| `User` | id, name, email (unique), passwordHash, createdAt |
| `Workspace` | id, name, createdAt |
| `Membership` | workspaceId, userId, role (`OWNER` \| `MEMBER`); unique per workspace+user |
| `Invitation` | id, workspaceId, token (unique), createdById, expiresAt, usedAt; single-use |
| `Project` | id, workspaceId, name, description, createdAt, updatedAt |
| `Task` | id, projectId, title, description, status, priority, assigneeId (nullable), dueDate (nullable, date-only), position, createdAt, updatedAt |

- IDs are app-generated text keys; timestamps are stored in UTC; `dueDate` is date-only (`YYYY-MM-DD`).
- Auth.js Credentials runs with JWT sessions; no adapter/session tables are required, and bcrypt password hashes live on `users`.
- SQLite has no native enum type: `role`, `status`, and `priority` are text columns constrained by Drizzle check constraints and Zod validation.
- Status values: `BACKLOG`, `TODO`, `IN_PROGRESS`, `IN_REVIEW`, `DONE`.
- Deletes cascade from workspace → projects → tasks; deleting an assignee/user nulls `assigneeId`.
- Moving a task updates its status and ordering in one transaction; the UI updates optimistically and rolls back with a toast on failure.
- Only workspace members can read workspace data; only the owner can change membership, invites, and workspace settings.
- Back up the SQLite file (and its WAL files or a `.backup` copy) as part of the documented operational setup.

## 6. Delivery phases

| Phase | Work | Exit criteria |
|---|---|---|
| **0. Design** | Penpot foundations, components, screens, prototypes | Design approved; gate cleared |
| **1. Foundation** | Scaffold app, theme snapshot, Drizzle SQLite schema/migrations, auth, app shell, seed script, Podman image + compose | Owner can sign in; theme matches both modes; lint/typecheck/tests run |
| **2. Team & projects** | First-run setup, team page, copy-link invites, invite acceptance, project CRUD | Owner invites a member end-to-end; member joins and sees projects |
| **3. Board & tasks** | Board columns, task card/order, task detail modal, CRUD, drag/drop persistence | Core task flow works and survives reload; permission checks covered |
| **4. Hardening** | Responsive polish, empty/loading/error states, accessibility pass, Playwright flow, README/env/backup docs | All MVP acceptance criteria pass; app runs locally from documented setup |

Production hosting must provide a single Node.js instance with a persistent disk for the SQLite database. If the target is serverless or multi-instance, migrate the Drizzle schema to Postgres before launch.

## 7. MVP acceptance criteria

- [ ] Owner completes first-run setup and lands on an empty projects home.
- [ ] Owner creates a copy-link invite; a second user signs up through it and joins the team.
- [ ] Member creates a project, then creates a task with assignee, priority, and due date.
- [ ] Task can be opened, edited, deleted, moved between all five columns, and reordered; changes persist after refresh.
- [ ] Member cannot perform owner-only actions; the restriction is enforced server-side.
- [ ] UI matches the approved Penpot design and theme in light and dark mode at desktop and mobile widths.
- [ ] Core screens are keyboard operable, show visible focus states, and pass an automated accessibility check with no critical issues.
- [ ] Empty, loading, error, and validation states are present; lint, typecheck, unit tests, and the core Playwright flow pass.
- [ ] SQLite data persists across an app restart; setup, backup, and environment steps are documented.

## 8. License

MIT — see [LICENSE](LICENSE).

## 9. Approval record

Approved 2026-12-24. Section 3 decisions are confirmed, including the SQLite + Drizzle + `better-sqlite3` stack.

- [x] MVP scope and out-of-scope list are approved.
- [x] Decisions in **Confirmed decisions** are accepted.
- [x] Theme tokens and typography plan are approved.
- [x] Penpot screen list covers everything needed for the MVP.
- [x] Phase 0 design gate and acceptance criteria are clear.

Next action: **final review and release sign-off**.
