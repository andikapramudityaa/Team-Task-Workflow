"use client";

import { useActionState, useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  createTask,
  deleteTask,
  updateTask,
} from "@/app/(app)/projects/[projectId]/actions";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type {
  DeleteTaskResult,
  TaskActionResult,
  TaskRecord,
} from "@/lib/form-state";
import {
  TASK_PRIORITIES,
  TASK_STATUSES,
  type TaskPriority,
  type TaskStatus,
} from "@/lib/permissions";
import {
  TASK_PRIORITY_LABELS,
  TASK_STATUS_LABELS,
} from "@/lib/tasks";
import type { BoardMember } from "@/components/board/task-card";

const inputClass =
  "h-11 rounded-md border-border bg-card px-4 text-sm shadow-xs placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50";
const selectClass =
  "h-11 w-full rounded-md border border-border bg-card px-3 text-sm text-foreground shadow-xs outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50";
const labelClass = "text-xs font-semibold text-foreground";

function TaskForm({
  mode,
  projectId,
  task,
  defaultStatus,
  members,
  onSaved,
  onDone,
  onDeleteRequested,
}: {
  mode: "create" | "edit";
  projectId: string;
  task?: TaskRecord | null;
  defaultStatus: TaskStatus;
  members: BoardMember[];
  onSaved: (task: TaskRecord) => void;
  onDone: () => void;
  onDeleteRequested: () => void;
}) {
  const router = useRouter();
  const action = mode === "edit" ? updateTask : createTask;
  const [state, formAction, pending] = useActionState<TaskActionResult | undefined, FormData>(
    action,
    undefined,
  );

  useEffect(() => {
    if (state?.ok) {
      toast.success(mode === "edit" ? "Task updated" : "Task created");
      onSaved(state.task);
      onDone();
      router.refresh();
    }
  }, [state, mode, onSaved, onDone, router]);

  const fieldId = (name: string) => `${mode}-task-${name}`;

  return (
    <form action={formAction} className="mt-5 space-y-4" noValidate>
      <input type="hidden" name="projectId" value={projectId} />
      {mode === "edit" && task ? <input type="hidden" name="taskId" value={task.id} /> : null}

      <div className="space-y-2">
        <Label htmlFor={fieldId("title")} className={labelClass}>
          Title
        </Label>
        <Input
          id={fieldId("title")}
          name="title"
          defaultValue={task?.title ?? ""}
          placeholder="Refine onboarding checklist"
          required
          maxLength={120}
          className={inputClass}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor={fieldId("description")} className={labelClass}>
          Description <span className="font-normal text-muted-foreground">(optional)</span>
        </Label>
        <Textarea
          id={fieldId("description")}
          name="description"
          defaultValue={task?.description ?? ""}
          placeholder="Add the context someone needs to finish this task."
          maxLength={2000}
          className="min-h-24 rounded-md border-border bg-card px-4 py-3 text-sm shadow-xs placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor={fieldId("status")} className={labelClass}>
            Status
          </Label>
          <select
            id={fieldId("status")}
            name="status"
            defaultValue={task?.status ?? defaultStatus}
            className={selectClass}
          >
            {TASK_STATUSES.map((status) => (
              <option key={status} value={status}>
                {TASK_STATUS_LABELS[status]}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-2">
          <Label htmlFor={fieldId("priority")} className={labelClass}>
            Priority
          </Label>
          <select
            id={fieldId("priority")}
            name="priority"
            defaultValue={task?.priority ?? ("MEDIUM" as TaskPriority)}
            className={selectClass}
          >
            {TASK_PRIORITIES.map((priority) => (
              <option key={priority} value={priority}>
                {TASK_PRIORITY_LABELS[priority]}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-2">
          <Label htmlFor={fieldId("assignee")} className={labelClass}>
            Assignee
          </Label>
          <select
            id={fieldId("assignee")}
            name="assigneeId"
            defaultValue={task?.assigneeId ?? "unassigned"}
            className={selectClass}
          >
            <option value="unassigned">Unassigned</option>
            {members.map((member) => (
              <option key={member.id} value={member.id}>
                {member.name}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-2">
          <Label htmlFor={fieldId("dueDate")} className={labelClass}>
            Due date
          </Label>
          <Input
            id={fieldId("dueDate")}
            name="dueDate"
            type="date"
            defaultValue={task?.dueDate ?? ""}
            className={inputClass}
          />
        </div>
      </div>

      {state && !state.ok ? (
        <p
          role="alert"
          className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm font-medium text-destructive"
        >
          {state.error}
        </p>
      ) : null}

      <div className="mt-6 flex flex-col-reverse gap-2 border-t border-border pt-5 sm:flex-row sm:items-center">
        {mode === "edit" && task ? (
          <Button
            type="button"
            variant="destructive"
            onClick={onDeleteRequested}
            className="h-11 rounded-md px-4 text-[13px] font-semibold shadow-xs sm:mr-auto"
          >
            Delete task
          </Button>
        ) : null}
        <div className="flex flex-col-reverse gap-2 sm:ml-auto sm:flex-row">
          <Button
            type="button"
            variant="outline"
            onClick={onDone}
            className="h-11 rounded-md px-4 text-[13px] font-semibold"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={pending}
            className="h-11 rounded-md px-4 text-[13px] font-semibold shadow-xs hover:bg-primary/90"
          >
            {pending ? "Saving…" : mode === "edit" ? "Save changes" : "Create task"}
          </Button>
        </div>
      </div>
    </form>
  );
}

function DeleteTaskForm({
  projectId,
  task,
  onDeleted,
  onDone,
  onCancel,
}: {
  projectId: string;
  task: TaskRecord;
  onDeleted: (taskId: string) => void;
  onDone: () => void;
  onCancel: () => void;
}) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState<DeleteTaskResult | undefined, FormData>(
    deleteTask,
    undefined,
  );

  useEffect(() => {
    if (state?.ok) {
      toast.success("Task deleted");
      onDeleted(state.taskId);
      onDone();
      router.refresh();
    }
  }, [state, onDeleted, onDone, router]);

  return (
    <form action={formAction} className="mt-5">
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="taskId" value={task.id} />

      <div className="rounded-[18px] border border-destructive/20 bg-destructive/5 p-4 text-sm leading-relaxed text-foreground">
        Delete <span className="font-semibold">{task.title}</span>? This cannot be undone.
      </div>

      {state && !state.ok ? (
        <p
          role="alert"
          className="mt-4 rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm font-medium text-destructive"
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
          Keep task
        </Button>
        <Button
          type="submit"
          variant="destructive"
          disabled={pending}
          className="h-11 rounded-md px-4 text-[13px] font-semibold shadow-xs"
        >
          {pending ? "Deleting…" : "Delete task"}
        </Button>
      </div>
    </form>
  );
}

export function TaskDialog({
  open,
  onOpenChange,
  projectId,
  members,
  task,
  defaultStatus = "TODO",
  onSaved,
  onDeleted,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId: string;
  members: BoardMember[];
  task?: TaskRecord | null;
  defaultStatus?: TaskStatus;
  onSaved: (task: TaskRecord) => void;
  onDeleted: (taskId: string) => void;
}) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const isEdit = Boolean(task);

  const close = useCallback(
    (next: boolean) => {
      if (!next) setConfirmDelete(false);
      onOpenChange(next);
    },
    [onOpenChange],
  );
  const handleDone = useCallback(() => close(false), [close]);
  const handleDeleteRequested = useCallback(() => setConfirmDelete(true), []);
  const handleDeleteCancelled = useCallback(() => setConfirmDelete(false), []);

  return (
    <Dialog open={open} onOpenChange={(next) => close(next)}>
      {open ? (
        <DialogContent
          showCloseButton
          className="max-h-[92svh] gap-0 overflow-y-auto rounded-[28px] border-border bg-card p-6 text-card-foreground shadow-theme max-sm:top-0 max-sm:left-0 max-sm:h-svh max-sm:max-h-none max-sm:w-screen max-sm:max-w-none max-sm:translate-x-0 max-sm:translate-y-0 max-sm:rounded-none max-sm:p-5 sm:max-w-[600px]"
        >
          <DialogHeader className="gap-2">
            <DialogTitle className="text-[26px] leading-tight font-bold tracking-[-0.02em] text-foreground">
              {isEdit ? "Task details" : "New task"}
            </DialogTitle>
            <DialogDescription className="text-sm leading-relaxed text-muted-foreground">
              {isEdit
                ? "Update the details, move it to another stage, or remove it."
                : "Capture the work, choose an owner, and place it in the workflow."}
            </DialogDescription>
          </DialogHeader>

          {confirmDelete && task ? (
            <DeleteTaskForm
              projectId={projectId}
              task={task}
              onDeleted={onDeleted}
              onDone={handleDone}
              onCancel={handleDeleteCancelled}
            />
          ) : (
            <TaskForm
              mode={isEdit ? "edit" : "create"}
              projectId={projectId}
              task={task}
              defaultStatus={defaultStatus}
              members={members}
              onSaved={onSaved}
              onDone={handleDone}
              onDeleteRequested={handleDeleteRequested}
            />
          )}
        </DialogContent>
      ) : null}
    </Dialog>
  );
}
