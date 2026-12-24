export type AuthFormState = { error?: string; ok?: boolean } | undefined;
export type ProjectFormState = { error?: string; ok?: boolean } | undefined;
export type TaskRecord = {
  id: string;
  projectId: string;
  title: string;
  description: string | null;
  status: "BACKLOG" | "TODO" | "IN_PROGRESS" | "IN_REVIEW" | "DONE";
  priority: "LOW" | "MEDIUM" | "HIGH" | "URGENT";
  assigneeId: string | null;
  dueDate: string | null;
  position: number;
};
export type TaskActionResult =
  | { ok: true; task: TaskRecord }
  | { ok: false; error: string };
export type DeleteTaskResult =
  | { ok: true; taskId: string }
  | { ok: false; error: string };
export type MoveTaskResult = { ok: true } | { ok: false; error: string };
