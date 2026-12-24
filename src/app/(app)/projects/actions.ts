"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { projects } from "@/db/schema";
import { getAuthContext } from "@/lib/auth-context";
import type { ProjectFormState } from "@/lib/form-state";
import { projectSchema } from "@/lib/validation";

function readProjectId(formData: FormData): string {
  const value = formData.get("projectId");
  return typeof value === "string" ? value : "";
}

export async function createProject(
  _previousState: ProjectFormState,
  formData: FormData,
): Promise<ProjectFormState> {
  const context = await getAuthContext();
  if (!context) return { error: "You must be signed in." };

  const parsed = projectSchema.safeParse({
    name: formData.get("name"),
    description: formData.get("description") ?? "",
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the project details." };

  const now = new Date();
  await db.insert(projects).values({
    workspaceId: context.workspaceId,
    name: parsed.data.name,
    description: parsed.data.description,
    createdAt: now,
    updatedAt: now,
  });

  revalidatePath("/projects");
  return { ok: true };
}

export async function updateProject(
  _previousState: ProjectFormState,
  formData: FormData,
): Promise<ProjectFormState> {
  const context = await getAuthContext();
  if (!context) return { error: "You must be signed in." };

  const projectId = readProjectId(formData);
  if (!projectId) return { error: "Project not found." };

  const parsed = projectSchema.safeParse({
    name: formData.get("name"),
    description: formData.get("description") ?? "",
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the project details." };

  const existing = await db
    .select({ id: projects.id })
    .from(projects)
    .where(and(eq(projects.id, projectId), eq(projects.workspaceId, context.workspaceId)))
    .limit(1);
  if (!existing[0]) return { error: "Project not found." };

  await db
    .update(projects)
    .set({ name: parsed.data.name, description: parsed.data.description, updatedAt: new Date() })
    .where(and(eq(projects.id, projectId), eq(projects.workspaceId, context.workspaceId)));

  revalidatePath("/projects");
  return { ok: true };
}

export async function deleteProject(
  _previousState: ProjectFormState,
  formData: FormData,
): Promise<ProjectFormState> {
  const context = await getAuthContext();
  if (!context) return { error: "You must be signed in." };

  const projectId = readProjectId(formData);
  if (!projectId) return { error: "Project not found." };

  const existing = await db
    .select({ id: projects.id })
    .from(projects)
    .where(and(eq(projects.id, projectId), eq(projects.workspaceId, context.workspaceId)))
    .limit(1);
  if (!existing[0]) return { error: "Project not found." };

  await db
    .delete(projects)
    .where(and(eq(projects.id, projectId), eq(projects.workspaceId, context.workspaceId)));

  revalidatePath("/projects");
  return { ok: true };
}
