"use client";

import { CalendarDays, GripVertical } from "lucide-react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { cn } from "@/lib/utils";
import { getInitials } from "@/lib/format";
import type { TaskRecord } from "@/lib/form-state";
import {
  formatDueDate,
  TASK_PRIORITY_BADGE_CLASSES,
  TASK_PRIORITY_LABELS,
} from "@/lib/tasks";

export type BoardMember = {
  id: string;
  name: string;
  email: string;
  initials: string;
  role: "OWNER" | "MEMBER";
};

type TaskCardContentProps = {
  task: TaskRecord;
  assignee?: BoardMember;
  onOpen?: () => void;
};

export function TaskCardContent({ task, assignee, onOpen }: TaskCardContentProps) {
  const due = formatDueDate(task.dueDate);

  return (
    <div className="relative rounded-[18px] border border-border bg-card shadow-xs transition-shadow hover:shadow-sm">
      <button
        type="button"
        onClick={onOpen}
        className="block w-full cursor-pointer rounded-[18px] p-3.5 pr-10 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
      >
        <span className="sr-only">Open task </span>
        <span className="line-clamp-2 block text-sm leading-[1.35] font-semibold text-foreground">
          {task.title}
        </span>
        <span className="mt-4 flex items-center gap-2">
          <span
            className={cn(
              "inline-flex h-6 items-center rounded-full px-2.5 text-[10px] font-semibold",
              TASK_PRIORITY_BADGE_CLASSES[task.priority],
            )}
          >
            {TASK_PRIORITY_LABELS[task.priority]}
          </span>
          {due ? (
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
              <CalendarDays className="size-3.5" />
              {due}
            </span>
          ) : null}
          {assignee ? (
            <span
              title={assignee.name}
              className="ml-auto flex size-6 shrink-0 items-center justify-center rounded-full bg-secondary text-[9px] font-semibold text-secondary-foreground"
            >
              {assignee.initials || getInitials(assignee.name)}
            </span>
          ) : null}
        </span>
      </button>
    </div>
  );
}

export function SortableTaskCard({
  task,
  assignee,
  onOpen,
  dragLabel,
}: {
  task: TaskRecord;
  assignee?: BoardMember;
  onOpen: (task: TaskRecord) => void;
  dragLabel: string;
}) {
  const { attributes, listeners, setActivatorNodeRef, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: task.id, data: { type: "task", status: task.status } });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <article
      ref={setNodeRef}
      style={style}
      className={cn("relative touch-manipulation", isDragging && "z-10 opacity-35")}
    >
      <TaskCardContent task={task} assignee={assignee} onOpen={() => onOpen(task)} />
      <button
        type="button"
        ref={setActivatorNodeRef}
        {...attributes}
        {...listeners}
        aria-label={`Move task ${task.title}`}
        title={dragLabel}
        className="absolute top-3 right-3 flex size-6 cursor-grab touch-none items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:outline-none active:cursor-grabbing"
      >
        <GripVertical className="size-4" />
      </button>
    </article>
  );
}
