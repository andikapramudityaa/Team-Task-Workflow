import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { and, asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { memberships, projects, tasks as tasksTable, users } from "@/db/schema";
import { ProjectBoard } from "@/components/board/project-board";
import type { BoardMember } from "@/components/board/task-card";
import { requireAuthContext } from "@/lib/auth-context";
import { getInitials } from "@/lib/format";
import type { TaskRecord } from "@/lib/form-state";

export const metadata: Metadata = {
  title: "Board",
};

export default async function ProjectBoardPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;
  const context = await requireAuthContext();

  const projectRows = await db
    .select({ id: projects.id, name: projects.name })
    .from(projects)
    .where(and(eq(projects.id, projectId), eq(projects.workspaceId, context.workspaceId)))
    .limit(1);

  const project = projectRows[0];
  if (!project) notFound();

  const memberRows = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      role: memberships.role,
    })
    .from(memberships)
    .innerJoin(users, eq(memberships.userId, users.id))
    .where(eq(memberships.workspaceId, context.workspaceId))
    .orderBy(asc(memberships.createdAt));

  const taskRows = await db
    .select({
      id: tasksTable.id,
      projectId: tasksTable.projectId,
      title: tasksTable.title,
      description: tasksTable.description,
      status: tasksTable.status,
      priority: tasksTable.priority,
      assigneeId: tasksTable.assigneeId,
      dueDate: tasksTable.dueDate,
      position: tasksTable.position,
    })
    .from(tasksTable)
    .where(eq(tasksTable.projectId, project.id))
    .orderBy(asc(tasksTable.status), asc(tasksTable.position), asc(tasksTable.createdAt));

  const members: BoardMember[] = memberRows.map((member) => ({
    id: member.id,
    name: member.name,
    email: member.email,
    initials: getInitials(member.name),
    role: member.role,
  }));

  return (
    <ProjectBoard
      project={project}
      initialTasks={taskRows as TaskRecord[]}
      members={members}
    />
  );
}
