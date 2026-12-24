"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import {
  closestCorners,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { arrayMove, sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { ChevronLeft, Plus } from "lucide-react";
import { toast } from "sonner";
import { moveTask } from "@/app/(app)/projects/[projectId]/actions";
import { BoardColumn } from "@/components/board/board-column";
import { TaskCardContent, type BoardMember } from "@/components/board/task-card";
import { TaskDialog } from "@/components/board/task-dialog";
import { Button } from "@/components/ui/button";
import { HorizontalScrollArea } from "@/components/ui/horizontal-scroll";
import type { TaskRecord } from "@/lib/form-state";
import { TASK_STATUSES, type TaskStatus } from "@/lib/permissions";

type DialogState =
  | { mode: "create"; status: TaskStatus }
  | { mode: "edit"; task: TaskRecord };

type MoveOutcome = {
  tasks: TaskRecord[];
  previous: TaskRecord[];
  status: TaskStatus;
  position: number;
};

function byPosition(a: TaskRecord, b: TaskRecord) {
  return a.position - b.position || a.id.localeCompare(b.id);
}

function computeMove(
  current: TaskRecord[],
  taskId: string,
  targetStatus: TaskStatus,
  targetIndex: number,
): MoveOutcome | null {
  const active = current.find((task) => task.id === taskId);
  if (!active) return null;

  if (active.status === targetStatus) {
    const column = current.filter((task) => task.status === targetStatus).sort(byPosition);
    const oldIndex = column.findIndex((task) => task.id === taskId);
    const newIndex = Math.max(0, Math.min(targetIndex, column.length - 1));
    if (oldIndex === newIndex) return null;

    const reordered = arrayMove(column, oldIndex, newIndex).map((task, index) => ({
      ...task,
      position: index,
    }));
    const others = current.filter((task) => task.status !== targetStatus);
    return {
      tasks: [...others, ...reordered],
      previous: current,
      status: targetStatus,
      position: newIndex,
    };
  }

  const targetColumn = current
    .filter((task) => task.status === targetStatus && task.id !== taskId)
    .sort(byPosition);
  const insertAt = Math.max(0, Math.min(targetIndex, targetColumn.length));
  const moved = { ...active, status: targetStatus };
  const nextTarget = [...targetColumn];
  nextTarget.splice(insertAt, 0, moved);
  const normalizedTarget = nextTarget.map((task, index) => ({ ...task, position: index }));

  const sourceRemaining = current
    .filter((task) => task.status === active.status && task.id !== taskId)
    .sort(byPosition)
    .map((task, index) => ({ ...task, position: index }));

  const untouched = current.filter(
    (task) => task.status !== active.status && task.status !== targetStatus,
  );

  return {
    tasks: [...untouched, ...normalizedTarget, ...sourceRemaining],
    previous: current,
    status: targetStatus,
    position: insertAt,
  };
}

export function ProjectBoard({
  project,
  initialTasks,
  members,
}: {
  project: { id: string; name: string };
  initialTasks: TaskRecord[];
  members: BoardMember[];
}) {
  const [tasks, setTasks] = useState<TaskRecord[]>(initialTasks);
  const [dialog, setDialog] = useState<DialogState | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const openTask = useCallback((task: TaskRecord) => {
    setDialog({ mode: "edit", task });
  }, []);

  const addTask = useCallback((status: TaskStatus) => {
    setDialog({ mode: "create", status });
  }, []);

  const handleOpenChange = useCallback((open: boolean) => {
    if (!open) setDialog(null);
  }, []);

  const handleSaved = useCallback((saved: TaskRecord) => {
    setTasks((current) => [...current.filter((task) => task.id !== saved.id), saved]);
  }, []);

  const handleDeleted = useCallback((taskId: string) => {
    setTasks((current) => current.filter((task) => task.id !== taskId));
  }, []);

  function handleDragStart(event: DragStartEvent) {
    setActiveId(String(event.active.id));
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    setActiveId(null);
    if (!over) return;

    const activeTaskId = String(active.id);
    const activeTask = tasks.find((task) => task.id === activeTaskId);
    if (!activeTask) return;

    const overId = String(over.id);
    let targetStatus: TaskStatus = activeTask.status;
    let targetIndex = 0;

    if (overId.startsWith("col:")) {
      targetStatus = overId.slice(4) as TaskStatus;
      targetIndex = tasks.filter(
        (task) => task.status === targetStatus && task.id !== activeTaskId,
      ).length;
    } else {
      const overTask = tasks.find((task) => task.id === overId);
      if (!overTask) return;
      targetStatus = overTask.status;

      if (targetStatus === activeTask.status) {
        const column = tasks.filter((task) => task.status === targetStatus).sort(byPosition);
        targetIndex = column.findIndex((task) => task.id === overTask.id);
      } else {
        const targetColumn = tasks
          .filter((task) => task.status === targetStatus && task.id !== activeTaskId)
          .sort(byPosition);
        const overIndex = targetColumn.findIndex((task) => task.id === overTask.id);
        targetIndex = overIndex < 0 ? targetColumn.length : overIndex;
      }
    }

    const outcome = computeMove(tasks, activeTaskId, targetStatus, targetIndex);
    if (!outcome) return;

    setTasks(outcome.tasks);
    void moveTask({
      projectId: project.id,
      taskId: activeTaskId,
      status: outcome.status,
      position: outcome.position,
    })
      .then((result) => {
        if (!result.ok) {
          setTasks(outcome.previous);
          toast.error(result.error || "Could not move task.");
        }
      })
      .catch(() => {
        setTasks(outcome.previous);
        toast.error("Could not move task.");
      });
  }

  const columns = Object.fromEntries(
    TASK_STATUSES.map((status) => [
      status,
      tasks.filter((task) => task.status === status).sort(byPosition),
    ]),
  ) as Record<TaskStatus, TaskRecord[]>;

  const activeTask = activeId ? tasks.find((task) => task.id === activeId) : undefined;
  const activeAssignee = activeTask
    ? members.find((member) => member.id === activeTask.assigneeId)
    : undefined;

  return (
    <div>
      <Link
        href="/projects"
        className="inline-flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
      >
        <ChevronLeft className="size-3.5" />
        Projects
        <span className="text-muted-foreground/60">/</span>
        <span className="text-foreground">{project.name}</span>
      </Link>

      <header className="mt-3 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-[28px] leading-tight font-bold tracking-[-0.03em] text-foreground">
              {project.name}
            </h1>
            <span className="inline-flex h-6 items-center rounded-full bg-accent px-2.5 text-[10px] font-semibold text-accent-foreground">
              {tasks.length} {tasks.length === 1 ? "task" : "tasks"}
            </span>
          </div>
          <p className="mt-2 text-sm text-muted-foreground">
            Drag cards across stages, or open one to edit its details.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div
            aria-label="Workspace members"
            className="hidden items-center sm:flex"
          >
            {members.slice(0, 4).map((member, index) => (
              <span
                key={member.id}
                title={member.name}
                className={`flex size-8 items-center justify-center rounded-full bg-secondary text-[10px] font-semibold text-secondary-foreground ring-2 ring-background ${index > 0 ? "-ml-2" : ""}`}
              >
                {member.initials}
              </span>
            ))}
            {members.length > 4 ? (
              <span className="-ml-2 flex size-8 items-center justify-center rounded-full bg-muted text-[10px] font-semibold text-muted-foreground ring-2 ring-background">
                +{members.length - 4}
              </span>
            ) : null}
          </div>
          <Button
            type="button"
            onClick={() => setDialog({ mode: "create", status: "TODO" })}
            className="h-11 rounded-md px-4 text-[13px] font-semibold shadow-xs hover:bg-primary-hover"
          >
            <Plus className="size-4" />
            New task
          </Button>
        </div>
      </header>

      <DndContext
        id="project-board"
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        onDragCancel={() => setActiveId(null)}
      >
        <HorizontalScrollArea
          ariaLabel="Workflow stages"
          className="mt-6"
          contentClassName="flex gap-4 px-0.5 pb-0.5"
        >
          {TASK_STATUSES.map((status) => (
            <BoardColumn
              key={status}
              status={status}
              tasks={columns[status]}
              members={members}
              onOpenTask={openTask}
              onAddTask={addTask}
            />
          ))}
        </HorizontalScrollArea>

        <DragOverlay dropAnimation={null}>
          {activeTask ? (
            <div className="w-[280px] rotate-1 opacity-95 drop-shadow-xl sm:w-[308px]">
              <TaskCardContent task={activeTask} assignee={activeAssignee} />
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>

      {dialog ? (
        <TaskDialog
          open
          onOpenChange={handleOpenChange}
          projectId={project.id}
          members={members}
          task={dialog.mode === "edit" ? dialog.task : undefined}
          defaultStatus={dialog.mode === "create" ? dialog.status : "TODO"}
          onSaved={handleSaved}
          onDeleted={handleDeleted}
        />
      ) : null}
    </div>
  );
}
