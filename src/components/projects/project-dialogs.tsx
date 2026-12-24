"use client";

import { useActionState, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, MoreHorizontal, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { createProject, deleteProject, updateProject } from "@/app/(app)/projects/actions";
import type { ProjectFormState } from "@/lib/form-state";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export type ProjectSummary = {
  id: string;
  name: string;
  description: string | null;
};

const inputClass =
  "h-11 rounded-md border-border bg-card px-4 text-sm shadow-xs placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50";
const labelClass = "text-xs font-semibold text-foreground";

function ProjectForm({
  mode,
  project,
  onDone,
  onCancel,
}: {
  mode: "create" | "edit";
  project?: ProjectSummary;
  onDone: () => void;
  onCancel: () => void;
}) {
  const router = useRouter();
  const action = mode === "create" ? createProject : updateProject;
  const [state, formAction, pending] = useActionState<ProjectFormState, FormData>(action, undefined);

  useEffect(() => {
    if (state?.ok) {
      toast.success(mode === "create" ? "Project created" : "Project updated");
      onDone();
      router.refresh();
    }
  }, [state, mode, onDone, router]);

  return (
    <form action={formAction} className="mt-5 space-y-4" noValidate>
      {mode === "edit" && project ? (
        <input type="hidden" name="projectId" value={project.id} />
      ) : null}

      <div className="space-y-2">
        <Label htmlFor={`project-name-${mode}`} className={labelClass}>
          Project name
        </Label>
        <Input
          id={`project-name-${mode}`}
          name="name"
          defaultValue={project?.name ?? ""}
          placeholder="Website Refresh"
          required
          maxLength={80}
          className={inputClass}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor={`project-description-${mode}`} className={labelClass}>
          Description <span className="font-normal text-muted-foreground">(optional)</span>
        </Label>
        <Textarea
          id={`project-description-${mode}`}
          name="description"
          defaultValue={project?.description ?? ""}
          placeholder="What is this project trying to achieve?"
          maxLength={280}
          className="min-h-24 rounded-md border-border bg-card px-4 py-3 text-sm shadow-xs placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50"
        />
      </div>

      {state?.error ? (
        <p
          role="alert"
          className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm font-medium text-destructive"
        >
          {state.error}
        </p>
      ) : null}

      <div className="mt-6 flex flex-col-reverse gap-2 border-t border-border pt-5 sm:flex-row sm:justify-end">
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          className="h-11 rounded-md px-4 text-[13px] font-semibold"
        >
          Cancel
        </Button>
        <Button
          type="submit"
          disabled={pending}
          className="h-11 rounded-md px-4 text-[13px] font-semibold shadow-xs hover:bg-primary-hover"
        >
          {pending ? "Saving…" : mode === "create" ? "Create project" : "Save changes"}
        </Button>
      </div>
    </form>
  );
}

function ProjectDialog({
  open,
  onOpenChange,
  mode,
  project,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: "create" | "edit";
  project?: ProjectSummary;
}) {
  const handleDone = useCallback(() => onOpenChange(false), [onOpenChange]);
  const handleCancel = useCallback(() => onOpenChange(false), [onOpenChange]);

  return (
    <Dialog open={open} onOpenChange={(next) => onOpenChange(next)}>
      {open ? (
        <DialogContent
          showCloseButton
          className="gap-0 rounded-[28px] border-border bg-card p-6 text-card-foreground shadow-theme sm:max-w-[500px]"
        >
          <DialogHeader className="gap-2">
            <DialogTitle className="text-[22px] font-semibold tracking-[-0.02em] text-foreground">
              {mode === "create" ? "New project" : "Edit project"}
            </DialogTitle>
            <DialogDescription className="text-sm leading-relaxed text-muted-foreground">
              {mode === "create"
                ? "Give the work a clear name and a short description."
                : "Update the project name or description."}
            </DialogDescription>
          </DialogHeader>
          <ProjectForm
            key={`${mode}-${project?.id ?? "new"}-${String(open)}`}
            mode={mode}
            project={project}
            onDone={handleDone}
            onCancel={handleCancel}
          />
        </DialogContent>
      ) : null}
    </Dialog>
  );
}

export function CreateProjectDialog() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        type="button"
        onClick={() => setOpen(true)}
        className="h-11 rounded-md px-4 text-[13px] font-semibold shadow-xs hover:bg-primary-hover"
      >
        <Plus className="size-4" />
        New project
      </Button>
      <ProjectDialog open={open} onOpenChange={setOpen} mode="create" />
    </>
  );
}

function DeleteProjectForm({
  project,
  onDone,
  onCancel,
}: {
  project: ProjectSummary;
  onDone: () => void;
  onCancel: () => void;
}) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState<ProjectFormState, FormData>(
    deleteProject,
    undefined,
  );

  useEffect(() => {
    if (state?.ok) {
      toast.success("Project deleted");
      onDone();
      router.refresh();
    }
  }, [state, onDone, router]);

  return (
    <form action={formAction} className="mt-5">
      <input type="hidden" name="projectId" value={project.id} />
      {state?.error ? (
        <p
          role="alert"
          className="mb-4 rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm font-medium text-destructive"
        >
          {state.error}
        </p>
      ) : null}
      <div className="flex flex-col-reverse gap-2 border-t border-border pt-5 sm:flex-row sm:justify-end">
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          className="h-11 rounded-md px-4 text-[13px] font-semibold"
        >
          Cancel
        </Button>
        <Button
          type="submit"
          variant="destructive"
          disabled={pending}
          className="h-11 rounded-md px-4 text-[13px] font-semibold shadow-xs"
        >
          {pending ? "Deleting…" : "Delete project"}
        </Button>
      </div>
    </form>
  );
}

function DeleteProjectDialog({
  open,
  onOpenChange,
  project,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  project: ProjectSummary;
}) {
  const handleDone = useCallback(() => onOpenChange(false), [onOpenChange]);
  const handleCancel = useCallback(() => onOpenChange(false), [onOpenChange]);

  return (
    <Dialog open={open} onOpenChange={(next) => onOpenChange(next)}>
      {open ? (
        <DialogContent
          showCloseButton
          className="gap-0 rounded-[28px] border-border bg-card p-6 text-card-foreground shadow-theme sm:max-w-[460px]"
        >
          <DialogHeader className="gap-2">
            <DialogTitle className="text-[22px] font-semibold tracking-[-0.02em] text-foreground">
              Delete project?
            </DialogTitle>
            <DialogDescription className="text-sm leading-relaxed text-muted-foreground">
              <span className="font-medium text-foreground">{project.name}</span> and all of its tasks
              will be permanently removed. This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DeleteProjectForm
            key={`delete-${project.id}-${String(open)}`}
            project={project}
            onDone={handleDone}
            onCancel={handleCancel}
          />
        </DialogContent>
      ) : null}
    </Dialog>
  );
}

const cardTones = [
  "bg-chart-1/15 text-chart-1",
  "bg-chart-2/15 text-chart-2",
  "bg-chart-3/15 text-chart-3",
  "bg-chart-5/15 text-chart-5",
];

export function ProjectCard({
  project,
  updatedAtLabel,
  toneIndex,
}: {
  project: ProjectSummary;
  updatedAtLabel: string;
  toneIndex: number;
}) {
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const tone = cardTones[toneIndex % cardTones.length];

  return (
    <article className="flex min-h-[232px] flex-col rounded-[24px] border border-border bg-card p-6 shadow-xs">
      <div className="flex items-start justify-between gap-3">
        <span className={`flex size-11 shrink-0 items-center justify-center rounded-[14px] ${tone}`}>
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="4" y="4" width="7" height="7" rx="1.5" />
            <rect x="13" y="4" width="7" height="7" rx="1.5" />
            <rect x="4" y="13" width="7" height="7" rx="1.5" />
            <rect x="13" y="13" width="7" height="7" rx="1.5" />
          </svg>
        </span>

        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-8 shrink-0 rounded-full text-muted-foreground hover:text-foreground"
                aria-label={`Actions for ${project.name}`}
              />
            }
          >
            <MoreHorizontal className="size-4" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-auto min-w-[180px] p-1.5">
            <DropdownMenuItem
              onClick={() => setEditOpen(true)}
              className="gap-2 px-2 py-2 whitespace-nowrap"
            >
              <Pencil className="size-4" />
              Edit project
            </DropdownMenuItem>
            <DropdownMenuItem
              variant="destructive"
              onClick={() => setDeleteOpen(true)}
              className="gap-2 px-2 py-2 whitespace-nowrap"
            >
              <Trash2 className="size-4" />
              Delete project
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <h2 className="mt-5 text-lg leading-snug font-semibold tracking-[-0.02em] text-foreground">
        <Link
          href={`/projects/${project.id}`}
          className="rounded-sm transition-colors hover:text-primary focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:outline-none"
        >
          {project.name}
        </Link>
      </h2>
      <p className="mt-2 line-clamp-3 text-[13px] leading-[1.55] text-muted-foreground">
        {project.description || "No description yet."}
      </p>
      <div className="mt-auto flex items-center justify-between gap-3 pt-5">
        <p className="text-xs text-muted-foreground">Updated {updatedAtLabel}</p>
        <Link
          href={`/projects/${project.id}`}
          className="inline-flex items-center gap-1 text-xs font-semibold text-accent-foreground transition-colors hover:text-primary focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:outline-none"
        >
          Open board
          <ArrowRight className="size-3.5" />
        </Link>
      </div>

      <ProjectDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        mode="edit"
        project={project}
      />
      <DeleteProjectDialog open={deleteOpen} onOpenChange={setDeleteOpen} project={project} />
    </article>
  );
}
