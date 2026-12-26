import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import Database from "better-sqlite3";
import { hashSync } from "bcryptjs";

const raw = (process.env.DATABASE_URL ?? process.env.APP_DB_PATH ?? "file:./data/app.db").trim();
const filePath = raw === ":memory:" ? raw : raw.startsWith("file:") ? raw.slice(5) : raw;
const dbPath = filePath === ":memory:" || path.isAbsolute(filePath) ? filePath : path.resolve(process.cwd(), filePath);

if (dbPath !== ":memory:") fs.mkdirSync(path.dirname(dbPath), { recursive: true });

const email = (process.env.SEED_OWNER_EMAIL ?? "owner@graven.dev").trim().toLowerCase();
const password = process.env.SEED_OWNER_PASSWORD ?? "password123";
const name = (process.env.SEED_OWNER_NAME ?? "Andika Pramuditya").trim();
const workspaceName = (process.env.SEED_WORKSPACE_NAME ?? "Graven").trim();
const seedDemoData = !["0", "false", "no", "off"].includes(
  (process.env.SEED_DEMO_DATA ?? "true").trim().toLowerCase(),
);

if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("SEED_OWNER_EMAIL must be a valid email address.");
if (password.length < 8) throw new Error("SEED_OWNER_PASSWORD must be at least 8 characters.");
if (!name) throw new Error("SEED_OWNER_NAME is required.");
if (!workspaceName) throw new Error("SEED_WORKSPACE_NAME is required.");

const demoMembers = [
  { key: "maya", name: "Maya Chen", email: "maya@graven.dev" },
  { key: "liam", name: "Liam Walker", email: "liam@graven.dev" },
  { key: "nina", name: "Nina Shah", email: "nina@graven.dev" },
];

const demoProject = {
  name: "Website Refresh",
  description: "Rebuild the marketing site around a clearer story and faster path to demo.",
};

// Status + position define the order cards appear in each stage.
const demoTasks = [
  {
    title: "Audit current sitemap",
    description: "List every live page, flag duplicates and dead ends, and mark what carries over to the new structure.",
    status: "BACKLOG",
    priority: "LOW",
    assignee: "owner",
    dueDate: "2026-12-26",
  },
  {
    title: "Collect brand references",
    description: "Gather visual and tone references from competitors and adjacent products to align the team before design starts.",
    status: "BACKLOG",
    priority: "LOW",
    assignee: "maya",
    dueDate: "2026-12-27",
  },
  {
    title: "Draft launch checklist",
    description: "Write the step-by-step checklist for launch day, from content freeze to announcing the new site.",
    status: "BACKLOG",
    priority: "MEDIUM",
    assignee: "liam",
    dueDate: "2026-12-29",
  },
  {
    title: "Redesign pricing page",
    description: "Rework the pricing page around three clear plans, a plain-language feature comparison, and one obvious call to action.",
    status: "TODO",
    priority: "HIGH",
    assignee: "maya",
    dueDate: "2026-12-28",
  },
  {
    title: "Write homepage hero copy",
    description: "Draft a headline, supporting line, and primary button that explain what the product does and who it is for.",
    status: "TODO",
    priority: "MEDIUM",
    assignee: "nina",
    dueDate: "2026-12-29",
  },
  {
    title: "Refresh customer logos",
    description: "Replace outdated customer marks with current, high-resolution versions and confirm usage approval.",
    status: "TODO",
    priority: "LOW",
    assignee: "nina",
    dueDate: "2027-01-03",
  },
  {
    title: "Refine onboarding checklist",
    description:
      "Cut the first-run checklist to five clear steps, link each item to its guide, and remove anything that does not help a new team send its first task.",
    status: "IN_PROGRESS",
    priority: "HIGH",
    assignee: "maya",
    dueDate: "2026-12-28",
  },
  {
    title: "Build pricing comparison table",
    description: "Turn the plan matrix into a responsive comparison table that stays readable on small screens.",
    status: "IN_PROGRESS",
    priority: "URGENT",
    assignee: "liam",
    dueDate: "2026-12-27",
  },
  {
    title: "Update product screenshots",
    description: "Retake the in-app screenshots with the current interface so the marketing pages show the product as it ships.",
    status: "IN_REVIEW",
    priority: "MEDIUM",
    assignee: "liam",
    dueDate: "2026-12-30",
  },
  {
    title: "QA mobile navigation",
    description: "Check the new navigation on small screens and confirm every menu opens, closes, and links to the right page.",
    status: "IN_REVIEW",
    priority: "HIGH",
    assignee: "nina",
    dueDate: "2026-12-30",
  },
  {
    title: "Review accessibility audit",
    description: "Go through the accessibility report, fix contrast and focus issues, and note anything that needs a follow-up task.",
    status: "IN_REVIEW",
    priority: "MEDIUM",
    assignee: "owner",
    dueDate: "2027-01-02",
  },
  {
    title: "Approve new brand palette",
    description: "Finalize the light and dark palette, including primary, accent, and status colors, before components are updated.",
    status: "DONE",
    priority: "MEDIUM",
    assignee: "owner",
    dueDate: "2026-12-23",
  },
];

function ensureDemoData(sqlite, workspaceId, ownerId, now) {
  let passwordHash = null;
  const memberIds = { owner: ownerId };

  demoMembers.forEach((member, index) => {
    const existing = sqlite.prepare("select id from users where email = ?").get(member.email);
    const userId = existing?.id ?? randomUUID();
    if (!existing) {
      passwordHash ??= hashSync(password, 12);
      sqlite
        .prepare("insert into users (id, name, email, password_hash, created_at) values (?, ?, ?, ?, ?)")
        .run(userId, member.name, member.email, passwordHash, now + index + 1);
    }

    const membership = sqlite
      .prepare("select id from memberships where workspace_id = ? and user_id = ?")
      .get(workspaceId, userId);
    if (!membership) {
      sqlite
        .prepare("insert into memberships (id, workspace_id, user_id, role, created_at) values (?, ?, ?, 'MEMBER', ?)")
        .run(randomUUID(), workspaceId, userId, now + index + 1);
    }
    memberIds[member.key] = userId;
  });

  let project = sqlite
    .prepare("select id from projects where workspace_id = ? and name = ? limit 1")
    .get(workspaceId, demoProject.name);
  if (!project) {
    const projectId = randomUUID();
    sqlite
      .prepare(
        "insert into projects (id, workspace_id, name, description, created_at, updated_at) values (?, ?, ?, ?, ?, ?)",
      )
      .run(projectId, workspaceId, demoProject.name, demoProject.description, now, now);
    project = { id: projectId };
  }

  const nextPositionByStatus = new Map();
  const insertedTasks = [];
  demoTasks.forEach((task, index) => {
    const existing = sqlite
      .prepare("select id from tasks where project_id = ? and title = ? limit 1")
      .get(project.id, task.title);
    if (existing) return;

    if (!nextPositionByStatus.has(task.status)) {
      const row = sqlite
        .prepare("select coalesce(max(position), -1) as maxPosition from tasks where project_id = ? and status = ?")
        .get(project.id, task.status);
      nextPositionByStatus.set(task.status, row.maxPosition + 1);
    }
    const position = nextPositionByStatus.get(task.status);
    nextPositionByStatus.set(task.status, position + 1);

    sqlite
      .prepare(
        `insert into tasks
          (id, project_id, title, description, status, priority, assignee_id, due_date, position, created_at, updated_at)
         values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        randomUUID(),
        project.id,
        task.title,
        task.description,
        task.status,
        task.priority,
        memberIds[task.assignee] ?? null,
        task.dueDate,
        position,
        now + index + 1,
        now + index + 1,
      );
    insertedTasks.push(task.title);
  });

  return { insertedTasks };
}

const sqlite = new Database(dbPath);
sqlite.pragma("journal_mode = WAL");
sqlite.pragma("foreign_keys = ON");

const now = Date.now();
const existingWorkspace = sqlite
  .prepare("select id, name from workspaces order by created_at asc limit 1")
  .get();

let workspaceId;
let ownerId;
let message;

if (existingWorkspace) {
  workspaceId = existingWorkspace.id;
  const demoProjectRow = sqlite
    .prepare("select id from projects where workspace_id = ? and name = ? limit 1")
    .get(workspaceId, demoProject.name);
  const projectCount = sqlite.prepare("select count(*) as count from projects where workspace_id = ?").get(workspaceId).count;
  const memberCount = sqlite.prepare("select count(*) as count from memberships where workspace_id = ?").get(workspaceId).count;

  if (!seedDemoData) {
    sqlite.close();
    console.log("Seed skipped: a workspace already exists.");
    process.exit(0);
  }

  if (!demoProjectRow && !(projectCount === 0 && memberCount <= 1)) {
    sqlite.close();
    console.log("Seed skipped: a workspace already exists with its own data.");
    process.exit(0);
  }

  const ownerMembership = sqlite
    .prepare("select user_id from memberships where workspace_id = ? and role = 'OWNER' order by created_at asc limit 1")
    .get(workspaceId);
  ownerId = ownerMembership?.user_id ?? sqlite.prepare("select id from users where email = ?").get(email)?.id;
  if (!ownerId) {
    sqlite.close();
    throw new Error("Existing workspace has no owner account to attach demo data to.");
  }

  const seedDemo = sqlite.transaction(() => ensureDemoData(sqlite, workspaceId, ownerId, now));
  const { insertedTasks } = seedDemo();
  message =
    insertedTasks.length > 0
      ? `Seeded demo data (${insertedTasks.length} new tasks) in existing workspace "${existingWorkspace.name}".`
      : `Seed skipped: demo data already exists in workspace "${existingWorkspace.name}".`;
  sqlite.close();
  console.log(message);
  process.exit(0);
}

workspaceId = randomUUID();
const existingUser = sqlite.prepare("select id from users where email = ?").get(email);
const userId = existingUser?.id ?? randomUUID();
const membershipId = randomUUID();
const passwordHash = hashSync(password, 12);

const seed = sqlite.transaction(() => {
  if (existingUser) {
    sqlite.prepare("update users set name = ?, password_hash = ? where id = ?").run(name, passwordHash, userId);
  } else {
    sqlite
      .prepare("insert into users (id, name, email, password_hash, created_at) values (?, ?, ?, ?, ?)")
      .run(userId, name, email, passwordHash, now);
  }

  sqlite.prepare("insert into workspaces (id, name, created_at) values (?, ?, ?)").run(workspaceId, workspaceName, now);
  sqlite
    .prepare("insert into memberships (id, workspace_id, user_id, role, created_at) values (?, ?, ?, 'OWNER', ?)")
    .run(membershipId, workspaceId, userId, now);

  if (seedDemoData) ensureDemoData(sqlite, workspaceId, userId, now);
});

seed();
sqlite.close();
console.log(
  seedDemoData
    ? `Seeded owner ${email} in workspace "${workspaceName}" with demo members, project, and tasks.`
    : `Seeded owner ${email} in workspace "${workspaceName}".`,
);
