import { z } from "zod";
import { TASK_PRIORITIES, TASK_STATUSES } from "@/lib/permissions";

const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email("Enter a valid email address."));

const passwordSchema = z.string().min(8, "Password must be at least 8 characters.").max(200);

export const signInSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Password is required."),
});

export type SignInInput = z.infer<typeof signInSchema>;

export const ownerSetupSchema = z.object({
  name: z.string().trim().min(1, "Name is required.").max(80, "Keep your name under 80 characters."),
  email: emailSchema,
  password: passwordSchema,
  workspaceName: z
    .string()
    .trim()
    .min(1, "Workspace name is required.")
    .max(60, "Keep the workspace name under 60 characters."),
});

export const inviteAcceptSchema = z.object({
  name: z.string().trim().min(1, "Name is required.").max(80, "Keep your name under 80 characters."),
  email: emailSchema,
  password: passwordSchema,
});

export const projectSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Project name is required.")
    .max(80, "Keep the project name under 80 characters."),
  description: z
    .string()
    .trim()
    .max(280, "Keep the description under 280 characters.")
    .optional()
    .transform((value) => (value ? value : null)),
});

export type ProjectInput = z.infer<typeof projectSchema>;

function isDateOnly(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export const taskSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Task title is required.")
    .max(120, "Keep the task title under 120 characters."),
  description: z
    .string()
    .trim()
    .max(2000, "Keep the description under 2000 characters.")
    .optional()
    .transform((value) => (value ? value : null)),
  status: z.enum(TASK_STATUSES),
  priority: z.enum(TASK_PRIORITIES),
  assigneeId: z
    .string()
    .trim()
    .optional()
    .transform((value) => (!value || value === "unassigned" ? null : value)),
  dueDate: z
    .string()
    .trim()
    .optional()
    .transform((value) => value ?? "")
    .refine((value) => value === "" || isDateOnly(value), "Use a valid due date.")
    .transform((value) => (value ? value : null)),
});

export type TaskInput = z.infer<typeof taskSchema>;

export const moveTaskSchema = z.object({
  projectId: z.string().min(1),
  taskId: z.string().min(1),
  status: z.enum(TASK_STATUSES),
  position: z.number().int().min(0),
});
