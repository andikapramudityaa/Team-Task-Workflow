import type { Metadata } from "next";
import { desc, eq } from "drizzle-orm";
import { LayoutGrid } from "lucide-react";
import { db } from "@/db";
import { projects } from "@/db/schema";
import { CreateProjectDialog, ProjectCard } from "@/components/projects/project-dialogs";
import { requireAuthContext } from "@/lib/auth-context";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = {
  title: "Projects",
};

export default async function ProjectsPage() {
  const context = await requireAuthContext();

  const rows = await db
    .select({
      id: projects.id,
      name: projects.name,
      description: projects.description,
      updatedAt: projects.updatedAt,
    })
    .from(projects)
    .where(eq(projects.workspaceId, context.workspaceId))
    .orderBy(desc(projects.updatedAt));

  const projectList = rows.map((row) => ({
    id: row.id,
    name: row.name,
    description: row.description,
    updatedAtLabel: formatDate(row.updatedAt),
  }));

  return (
    <div>
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[30px] leading-tight font-bold tracking-[-0.03em] text-foreground">
            Projects
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">Plan, assign, and ship together.</p>
        </div>
        <CreateProjectDialog />
      </header>

      {projectList.length === 0 ? (
        <section
          aria-label="Projects list"
          className="mt-8 rounded-[28px] border border-border bg-card p-6 shadow-xs lg:p-8"
        >
          <div className="mx-auto flex max-w-md flex-col items-center rounded-[22px] bg-muted px-6 py-12 text-center">
            <span className="flex size-14 items-center justify-center rounded-[18px] bg-accent text-accent-foreground">
              <LayoutGrid className="size-6" />
            </span>
            <h2 className="mt-6 text-base font-semibold text-foreground">No projects yet</h2>
            <p className="mt-2 max-w-xs text-xs leading-[1.6] text-muted-foreground">
              Create the first project to start organizing the team&apos;s work.
            </p>
          </div>
        </section>
      ) : (
        <>
          <div className="mt-8 flex items-center gap-3">
            <h2 className="text-sm font-semibold text-foreground">All projects</h2>
            <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-muted px-2 text-[11px] font-semibold text-muted-foreground">
              {projectList.length}
            </span>
          </div>
          <section
            aria-label="Projects list"
            className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
          >
            {projectList.map((project, index) => (
              <ProjectCard
                key={project.id}
                project={{
                  id: project.id,
                  name: project.name,
                  description: project.description,
                }}
                updatedAtLabel={project.updatedAtLabel}
                toneIndex={index}
              />
            ))}
          </section>
        </>
      )}
    </div>
  );
}
