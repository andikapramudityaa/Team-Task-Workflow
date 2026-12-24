import type { TaskPriority, TaskStatus } from "@/lib/permissions";

export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  BACKLOG: "Backlog",
  TODO: "To Do",
  IN_PROGRESS: "In progress",
  IN_REVIEW: "In review",
  DONE: "Done",
};

export const TASK_STATUS_DOT_CLASSES: Record<TaskStatus, string> = {
  BACKLOG: "bg-muted-foreground",
  TODO: "bg-accent-foreground",
  IN_PROGRESS: "bg-primary",
  IN_REVIEW: "bg-secondary-foreground",
  DONE: "bg-chart-5",
};

export const TASK_PRIORITY_LABELS: Record<TaskPriority, string> = {
  LOW: "Low",
  MEDIUM: "Medium",
  HIGH: "High",
  URGENT: "Urgent",
};

export const TASK_PRIORITY_BADGE_CLASSES: Record<TaskPriority, string> = {
  LOW: "bg-muted text-muted-foreground",
  MEDIUM: "bg-accent text-accent-foreground",
  HIGH: "bg-secondary text-secondary-foreground",
  URGENT: "bg-destructive text-destructive-foreground",
};

const dueDateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

export function formatDueDate(value: string | null): string | null {
  if (!value) return null;
  const date = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return value;
  return dueDateFormatter.format(date);
}
