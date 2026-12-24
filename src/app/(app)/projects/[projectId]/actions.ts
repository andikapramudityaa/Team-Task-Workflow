"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { sqlite } from "@/db";
import { getAuthContext, type AuthContext } from "@/lib/auth-context";
import type {
  DeleteTaskResult,
  MoveTaskResult,
  TaskActionResult,
  TaskRecord,
} from "@/lib/form-state";
import type { TaskStatus } from "@/lib/permissions";
import { moveTaskSchema, taskSchema } from "@/lib/validation";

function formValue(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

function getProject(projectId: string, workspaceId: string): { id: string } | undefined {
  return sqlite
    .prepare("select id from projects where id = ? and workspace_id = ?")
    .get(projectId, workspaceId) as { id: string } | undefined;
}

function isWorkspaceMember(workspaceId: string, userId: string): boolean {
  return Boolean(
    sqlite
      .prepare("select 1 as present from memberships where workspace_id = ? and user_id = ?")
      .get(workspaceId, userId),
  );
}

function getTask(taskId: string, workspaceId: string): TaskRecord | undefined {
  return sqlite
    .prepare(
      `select t.id as id, t.project_id as projectId, t.title as title, t.description as description,
              t.status as status, t.priority as priority, t.assignee_id as assigneeId,
              t.due_date as dueDate, t.position as position
         from tasks t
         join projects p on p.id = t.project_id
        where t.id = ? and p.workspace_id = ?`,
    )
    .get(taskId, workspaceId) as TaskRecord | undefined;
}

function nextPosition(projectId: string, status: TaskStatus): number {
  const row = sqlite
    .prepare("select coalesce(max(position), -1) + 1 as next from tasks where project_id = ? and status = ?")
    .get(projectId, status) as { next: number };
  return row.next;
}

function reindexColumn(projectId: string, status: string): void {
  const rows = sqlite
    .prepare(
      "select id from tasks where project_id = ? and status = ? order by position asc, created_at asc",
    )
    .all(projectId, status) as Array<{ id: string }>;
  const update = sqlite.prepare("update tasks set position = ? where id = ?");
  rows.forEach((row, index) => update.run(index, row.id));
}

function parseTaskForm(formData: FormData) {
  return taskSchema.safeParse({
    title: formData.get("title"),
    description: formValue(formData, "description"),
    status: formValue(formData, "status"),
    priority: formValue(formData, "priority"),
    assigneeId: formValue(formData, "assigneeId") || "unassigned",
    dueDate: formValue(formData, "dueDate"),
  });
}

function touchProject(projectId: string, now: number): void {
  sqlite.prepare("update projects set updated_at = ? where id = ?").run(now, projectId);
}

function validateAssignee(context: AuthContext, assigneeId: string | null): boolean {
  return assigneeId === null || isWorkspaceMember(context.workspaceId, assigneeId);
}

export async function createTask(
  _previousState: TaskActionResult | undefined,
  formData: FormData,
): Promise<TaskActionResult> {
  const context = await getAuthContext();
  if (!context) return { ok: false, error: "You must be signed in." };

  const projectId = formValue(formData, "projectId");
  if (!getProject(projectId, context.workspaceId)) {
    return { ok: false, error: "Project not found." };
  }

  const parsed = parseTaskForm(formData);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the task details." };
  }
  if (!validateAssignee(context, parsed.data.assigneeId)) {
    return { ok: false, error: "Assignee must be a workspace member." };
  }

  const now = Date.now();
  const task: TaskRecord = {
    id: randomUUID(),
    projectId,
    title: parsed.data.title,
    description: parsed.data.description,
    status: parsed.data.status,
    priority: parsed.data.priority,
    assigneeId: parsed.data.assigneeId,
    dueDate: parsed.data.dueDate,
    position: nextPosition(projectId, parsed.data.status),
  };

  sqlite.transaction(() => {
    sqlite
      .prepare(
        `insert into tasks
           (id, project_id, title, description, status, priority, assignee_id, due_date, position, created_at, updated_at)
         values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        task.id,
        task.projectId,
        task.title,
        task.description,
        task.status,
        task.priority,
        task.assigneeId,
        task.dueDate,
        task.position,
        now,
        now,
      );
    touchProject(projectId, now);
  })();

  revalidatePath("/projects");
  revalidatePath(`/projects/${projectId}`);
  return { ok: true, task };
}

export async function updateTask(
  _previousState: TaskActionResult | undefined,
  formData: FormData,
): Promise<TaskActionResult> {
  const context = await getAuthContext();
  if (!context) return { ok: false, error: "You must be signed in." };

  const projectId = formValue(formData, "projectId");
  const taskId = formValue(formData, "taskId");
  const existing = getTask(taskId, context.workspaceId);
  if (!existing || existing.projectId !== projectId || !getProject(projectId, context.workspaceId)) {
    return { ok: false, error: "Task not found." };
  }

  const parsed = parseTaskForm(formData);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the task details." };
  }
  if (!validateAssignee(context, parsed.data.assigneeId)) {
    return { ok: false, error: "Assignee must be a workspace member." };
  }

  const now = Date.now();
  const statusChanged = parsed.data.status !== existing.status;
  const position = statusChanged ? nextPosition(projectId, parsed.data.status) : existing.position;
  const task: TaskRecord = {
    ...existing,
    title: parsed.data.title,
    description: parsed.data.description,
    status: parsed.data.status,
    priority: parsed.data.priority,
    assigneeId: parsed.data.assigneeId,
    dueDate: parsed.data.dueDate,
    position,
  };

  sqlite.transaction(() => {
    sqlite
      .prepare(
        `update tasks
            set title = ?, description = ?, status = ?, priority = ?, assignee_id = ?, due_date = ?,
                position = ?, updated_at = ?
          where id = ?`,
      )
      .run(
        task.title,
        task.description,
        task.status,
        task.priority,
        task.assigneeId,
        task.dueDate,
        task.position,
        now,
        task.id,
      );
    if (statusChanged) {
      reindexColumn(projectId, existing.status);
      reindexColumn(projectId, task.status);
    }
    touchProject(projectId, now);
  })();

  revalidatePath("/projects");
  revalidatePath(`/projects/${projectId}`);
  return { ok: true, task };
}

export async function deleteTask(
  _previousState: DeleteTaskResult | undefined,
  formData: FormData,
): Promise<DeleteTaskResult> {
  const context = await getAuthContext();
  if (!context) return { ok: false, error: "You must be signed in." };

  const projectId = formValue(formData, "projectId");
  const taskId = formValue(formData, "taskId");
  const existing = getTask(taskId, context.workspaceId);
  if (!existing || existing.projectId !== projectId || !getProject(projectId, context.workspaceId)) {
    return { ok: false, error: "Task not found." };
  }

  const now = Date.now();
  sqlite.transaction(() => {
    sqlite.prepare("delete from tasks where id = ?").run(taskId);
    reindexColumn(projectId, existing.status);
    touchProject(projectId, now);
  })();

  revalidatePath("/projects");
  revalidatePath(`/projects/${projectId}`);
  return { ok: true, taskId };
}

export async function moveTask(input: {
  projectId: string;
  taskId: string;
  status: TaskStatus;
  position: number;
}): Promise<MoveTaskResult> {
  const context = await getAuthContext();
  if (!context) return { ok: false, error: "You must be signed in." };

  const parsed = moveTaskSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid task move." };

  const { projectId, taskId, status, position } = parsed.data;
  const task = getTask(taskId, context.workspaceId);
  if (!task || task.projectId !== projectId || !getProject(projectId, context.workspaceId)) {
    return { ok: false, error: "Task not found." };
  }

  const now = Date.now();
  sqlite.transaction(() => {
    const sourceStatus = task.status;
    const targetIds = (
      sqlite
        .prepare(
          "select id from tasks where project_id = ? and status = ? and id <> ? order by position asc, created_at asc",
        )
        .all(projectId, status, taskId) as Array<{ id: string }>
    ).map((row) => row.id);

    const insertAt = Math.min(Math.max(0, position), targetIds.length);
    targetIds.splice(insertAt, 0, taskId);

    sqlite
      .prepare("update tasks set status = ?, updated_at = ? where id = ?")
      .run(status, now, taskId);

    const updatePosition = sqlite.prepare("update tasks set position = ? where id = ?");
    targetIds.forEach((id, index) => updatePosition.run(index, id));

    if (sourceStatus !== status) reindexColumn(projectId, sourceStatus);
    touchProject(projectId, now);
  })();

  revalidatePath("/projects");
  revalidatePath(`/projects/${projectId}`);
  return { ok: true };
}
