"use client";

import { Plus } from "lucide-react";
import { useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { cn } from "@/lib/utils";
import type { TaskRecord } from "@/lib/form-state";
import type { TaskStatus } from "@/lib/permissions";
import {
  TASK_STATUS_DOT_CLASSES,
  TASK_STATUS_LABELS,
} from "@/lib/tasks";
import { SortableTaskCard, type BoardMember } from "@/components/board/task-card";

type BoardColumnProps = {
  status: TaskStatus;
  tasks: TaskRecord[];
  members: BoardMember[];
  onOpenTask: (task: TaskRecord) => void;
  onAddTask: (status: TaskStatus) => void;
};

export function BoardColumn({ status, tasks, members, onOpenTask, onAddTask }: BoardColumnProps) {
  const label = TASK_STATUS_LABELS[status];
  const { setNodeRef, isOver } = useDroppable({
    id: `col:${status}`,
    data: { type: "column", status },
  });

  return (
    <section
      ref={setNodeRef}
      aria-label={`${label} column`}
      className={cn(
        "flex min-h-[540px] w-[286px] shrink-0 snap-start flex-col rounded-[24px] bg-muted p-2.5 transition-shadow sm:w-[300px] xl:min-h-[calc(100svh-228px)] xl:w-auto xl:min-w-0",
        isOver && "ring-2 ring-primary/40",
      )}
    >
      <header className="flex items-center gap-2 px-2 py-2">
        <span aria-hidden="true" className={cn("size-2 shrink-0 rounded-full", TASK_STATUS_DOT_CLASSES[status])} />
        <h2 className="truncate text-[13px] font-semibold text-foreground">{label}</h2>
        <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-full border border-border bg-card text-[10px] font-semibold text-muted-foreground">
          {tasks.length}
        </span>
        <button
          type="button"
          onClick={() => onAddTask(status)}
          aria-label={`Add task to ${label}`}
          title={`Add task to ${label}`}
          className="ml-auto flex size-7 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-card hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:outline-none"
        >
          <Plus className="size-4" />
        </button>
      </header>

      <SortableContext items={tasks.map((task) => task.id)} strategy={verticalListSortingStrategy}>
        <div className="flex flex-1 flex-col gap-2.5">
          {tasks.map((task) => (
            <SortableTaskCard
              key={task.id}
              task={task}
              assignee={members.find((member) => member.id === task.assigneeId)}
              onOpen={onOpenTask}
              dragLabel={`Drag to move ${task.title}`}
            />
          ))}
          {tasks.length === 0 ? (
            <div className="flex flex-1 items-center justify-center rounded-[18px] border border-dashed border-border px-4 py-8 text-center text-xs leading-relaxed text-muted-foreground">
              No tasks yet
              <br />
              Drop a task here
            </div>
          ) : null}
        </div>
      </SortableContext>

      <button
        type="button"
        onClick={() => onAddTask(status)}
        className="mt-2 flex items-center gap-1.5 rounded-[12px] px-2 py-2 text-left text-xs font-medium text-muted-foreground transition-colors hover:bg-card/70 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:outline-none"
      >
        <Plus className="size-3.5" />
        Add task
      </button>
    </section>
  );
}
