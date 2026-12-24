export const ROLES = ["OWNER", "MEMBER"] as const;
export type Role = (typeof ROLES)[number];

export const TASK_STATUSES = ["BACKLOG", "TODO", "IN_PROGRESS", "IN_REVIEW", "DONE"] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export const TASK_PRIORITIES = ["LOW", "MEDIUM", "HIGH", "URGENT"] as const;
export type TaskPriority = (typeof TASK_PRIORITIES)[number];

export function isOwner(role: Role): boolean {
  return role === "OWNER";
}

export function canManageWorkspace(role: Role): boolean {
  return isOwner(role);
}

export function canManageProjectsAndTasks(role: Role): boolean {
  return role === "OWNER" || role === "MEMBER";
}
