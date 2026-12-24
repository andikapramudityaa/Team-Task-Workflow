import { z } from "zod";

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
