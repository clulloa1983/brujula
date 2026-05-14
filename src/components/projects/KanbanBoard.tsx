"use client";

import { useState } from "react";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { CalendarIcon, Plus, MoreHorizontal, Pencil } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { TaskForm } from "@/components/tasks/TaskForm";
import { TaskContextMenu } from "@/components/tasks/TaskContextMenu";
import { PRIORITY_CONFIG } from "@/types";
import type { TaskWithRelations, TaskStatus, Priority, ProjectWithChildren } from "@/types";

const COLUMNS: { status: TaskStatus; label: string; color: string }[] = [
  { status: "TODO", label: "Por hacer", color: "border-t-muted-foreground/30" },
  { status: "IN_PROGRESS", label: "En progreso", color: "border-t-blue-400" },
  { status: "DONE", label: "Hecho", color: "border-t-green-500" },
];

interface KanbanBoardProps {
  tasks: TaskWithRelations[];
  projects: ProjectWithChildren[];
  projectId: string;
  onUpdateStatus: (id: string, status: TaskStatus) => Promise<void>;
  onDelete: (id: string) => void;
  onUpdate: (id: string, data: Partial<TaskWithRelations>) => Promise<void>;
  onDuplicate: (task: TaskWithRelations) => Promise<void>;
  onCreateTask: (data: {
    title: string; description?: string; priority?: Priority;
    scheduledAt?: Date | null; projectId?: string | null;
    sectionId?: string | null; tagIds?: string[];
  }) => Promise<void>;
}

interface KanbanCardProps {
  task: TaskWithRelations;
  projects: ProjectWithChildren[];
  isDragging: boolean;
  onDragStart: (id: string) => void;
  onDelete: (id: string) => void;
  onUpdate: (id: string, data: Partial<TaskWithRelations>) => Promise<void>;
  onDuplicate: (task: TaskWithRelations) => Promise<void>;
}

function KanbanCard({ task, projects, isDragging, onDragStart, onDelete, onUpdate, onDuplicate }: KanbanCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const priorityCfg = PRIORITY_CONFIG[task.priority];

  if (isEditing) {
    return (
      <div className="rounded-lg border border-border bg-card p-1">
        <TaskForm
          projectId={task.projectId}
          sectionId={task.sectionId}
          defaultTitle={task.title}
          defaultDescription={task.description ?? ""}
          defaultPriority={task.priority}
          defaultDate={task.scheduledAt ? new Date(task.scheduledAt) : null}
          submitLabel="Guardar"
          onSubmit={async (data) => { await onUpdate(task.id, data); setIsEditing(false); }}
          onCancel={() => setIsEditing(false)}
        />
      </div>
    );
  }

  return (
    <div
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData("taskId", task.id);
        e.dataTransfer.effectAllowed = "move";
        onDragStart(task.id);
      }}
      className={cn(
        "group cursor-grab rounded-lg border border-border bg-card p-3 shadow-sm",
        "active:cursor-grabbing transition-all hover:shadow-md",
        isDragging && "opacity-50 ring-2 ring-primary/30"
      )}
    >
      {/* Barra de color de prioridad */}
      <div
        className="mb-2 h-0.5 w-8 rounded-full"
        style={{ backgroundColor: task.priority !== "P4" ? priorityCfg.color : "transparent" }}
      />

      <p className="text-sm leading-snug">{task.title}</p>

      {/* Metadatos */}
      {(task.scheduledAt || (task.tags?.length ?? 0) > 0) && (
        <div className="mt-2 flex flex-wrap items-center gap-2">
          {task.scheduledAt && (
            <span className="flex items-center gap-1 text-xs text-muted-foreground">
              <CalendarIcon className="h-3 w-3" />
              {format(new Date(task.scheduledAt), "d MMM", { locale: es })}
            </span>
          )}
          {task.tags?.map((tag) => (
            <span
              key={tag.id}
              className="rounded-full px-1.5 py-0.5 text-xs"
              style={{ backgroundColor: tag.color + "22", color: tag.color }}
            >
              {tag.name}
            </span>
          ))}
        </div>
      )}

      {/* Acciones en hover */}
      <div className="mt-2 flex items-center justify-end gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
        <Button
          variant="ghost" size="icon"
          className="h-6 w-6 text-muted-foreground hover:text-foreground"
          onClick={() => setIsEditing(true)}
        >
          <Pencil className="h-3 w-3" />
        </Button>
        <TaskContextMenu
          task={task}
          projects={projects}
          onEdit={() => setIsEditing(true)}
          onDelete={() => onDelete(task.id)}
          onDuplicate={() => onDuplicate(task)}
          onSetDate={(date) => onUpdate(task.id, { scheduledAt: date })}
          onSetPriority={(p) => onUpdate(task.id, { priority: p })}
          onMoveToProject={(projectId) => onUpdate(task.id, { projectId })}
        >
          <Button
            variant="ghost" size="icon"
            className="h-6 w-6 text-muted-foreground hover:text-foreground"
          >
            <MoreHorizontal className="h-3.5 w-3.5" />
          </Button>
        </TaskContextMenu>
      </div>
    </div>
  );
}

export function KanbanBoard({
  tasks, projects, projectId, onUpdateStatus, onDelete, onUpdate, onDuplicate, onCreateTask,
}: KanbanBoardProps) {
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [overColumn, setOverColumn] = useState<TaskStatus | null>(null);
  const [addingInColumn, setAddingInColumn] = useState<TaskStatus | null>(null);

  const handleDrop = async (e: React.DragEvent, targetStatus: TaskStatus) => {
    e.preventDefault();
    const taskId = e.dataTransfer.getData("taskId");
    if (!taskId) return;
    setDraggingId(null);
    setOverColumn(null);
    const task = tasks.find((t) => t.id === taskId);
    if (task && task.status !== targetStatus) {
      await onUpdateStatus(taskId, targetStatus);
    }
  };

  return (
    <div className="flex h-full gap-4 overflow-x-auto px-6 py-4">
      {COLUMNS.map(({ status, label, color }) => {
        const colTasks = tasks.filter((t) => t.status === status);
        const isOver = overColumn === status;

        return (
          <div
            key={status}
            className="flex w-72 shrink-0 flex-col"
            onDragOver={(e) => { e.preventDefault(); setOverColumn(status); }}
            onDragLeave={() => setOverColumn(null)}
            onDrop={(e) => handleDrop(e, status)}
          >
            {/* Cabecera columna */}
            <div className={cn("mb-3 rounded-t-md border-t-4 bg-muted/30 px-3 py-2", color)}>
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold">{label}</span>
                <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                  {colTasks.length}
                </span>
              </div>
            </div>

            {/* Drop zone */}
            <div
              className={cn(
                "flex flex-1 flex-col gap-2 rounded-b-md p-2 transition-colors",
                isOver && "bg-accent/40 ring-2 ring-inset ring-primary/20"
              )}
            >
              {colTasks.map((task) => (
                <KanbanCard
                  key={task.id}
                  task={task}
                  projects={projects}
                  isDragging={draggingId === task.id}
                  onDragStart={setDraggingId}
                  onDelete={onDelete}
                  onUpdate={onUpdate}
                  onDuplicate={onDuplicate}
                />
              ))}

              {/* Añadir tarea a esta columna */}
              {addingInColumn === status ? (
                <div className="rounded-lg border border-border bg-card shadow-sm">
                  <TaskForm
                    projectId={projectId}
                    onSubmit={async (data) => {
                      await onCreateTask({ ...data, projectId });
                      // La tarea se crea como TODO por defecto; si es otra columna, actualizamos status
                      setAddingInColumn(null);
                    }}
                    onCancel={() => setAddingInColumn(null)}
                  />
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setAddingInColumn(status)}
                  className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-sm text-muted-foreground/60 hover:bg-accent hover:text-muted-foreground transition-colors group"
                >
                  <Plus className="h-4 w-4 opacity-0 group-hover:opacity-100 transition-opacity" />
                  Añadir tarea
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
