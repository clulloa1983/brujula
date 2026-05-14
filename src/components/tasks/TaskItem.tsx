"use client";

import { useState } from "react";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { CalendarIcon, Pencil, MoreHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { PriorityBadge } from "@/components/common/PriorityBadge";
import { TagBadge } from "@/components/common/TagBadge";
import { TaskContextMenu } from "./TaskContextMenu";
import { TaskForm } from "./TaskForm";
import { PRIORITY_CONFIG } from "@/types";
import type { TaskWithRelations, Priority, ProjectWithChildren } from "@/types";

interface TaskItemProps {
  task: TaskWithRelations;
  projects?: ProjectWithChildren[];
  onComplete: (id: string) => void;
  onDelete: (id: string) => void;
  onUpdate: (id: string, data: Partial<TaskWithRelations>) => Promise<void>;
  onDuplicate: (task: TaskWithRelations) => Promise<void>;
  onAddAbove?: (task: TaskWithRelations) => void;
  onAddBelow?: (task: TaskWithRelations) => void;
}

export function TaskItem({
  task,
  projects = [],
  onComplete,
  onDelete,
  onUpdate,
  onDuplicate,
  onAddAbove,
  onAddBelow,
}: TaskItemProps) {
  const [isCompleting, setIsCompleting] = useState(false);
  const [isFading, setIsFading] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  const priorityCfg = PRIORITY_CONFIG[task.priority];

  const handleComplete = () => {
    if (isFading || isCompleting) return;
    setIsCompleting(true);
    setTimeout(() => setIsFading(true), 400);
    setTimeout(() => onComplete(task.id), 1500);
  };

  const handleEditSubmit = async (data: Parameters<typeof onUpdate>[1]) => {
    await onUpdate(task.id, data);
    setIsEditing(false);
  };

  // Modo edición: muestra el formulario inline
  if (isEditing) {
    return (
      <div className="py-1">
        <TaskForm
          projectId={task.projectId}
          sectionId={task.sectionId}
          defaultTitle={task.title}
          defaultDescription={task.description ?? ""}
          defaultPriority={task.priority}
          defaultDate={task.scheduledAt ? new Date(task.scheduledAt) : null}
          onSubmit={handleEditSubmit}
          onCancel={() => setIsEditing(false)}
          submitLabel="Guardar"
        />
      </div>
    );
  }

  return (
    <div
      className={cn(
        "group flex items-start gap-3 rounded-md px-2 py-2 transition-all hover:bg-accent/40",
        isFading && "pointer-events-none opacity-0 transition-opacity duration-500"
      )}
    >
      {/* Checkbox circular con color de prioridad */}
      <button
        type="button"
        onClick={handleComplete}
        aria-label="Completar tarea"
        className={cn(
          "mt-0.5 shrink-0 rounded-full border-2 transition-all duration-200",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          "hover:scale-110",
          isCompleting ? "scale-110" : ""
        )}
        style={{
          width: 18,
          height: 18,
          borderColor: priorityCfg.color,
          backgroundColor: isCompleting ? priorityCfg.color : "transparent",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {isCompleting && (
          <svg viewBox="0 0 12 12" width="10" height="10" aria-hidden>
            <path
              d="M2 6l3 3 5-5"
              stroke="white"
              strokeWidth="1.8"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        )}
      </button>

      {/* Contenido */}
      <div className="min-w-0 flex-1">
        <p
          className={cn(
            "text-sm leading-snug",
            isCompleting && "line-through text-muted-foreground"
          )}
        >
          {task.title}
        </p>

        {/* Metadatos */}
        {(task.scheduledAt || task.priority !== "P4" || (task.tags?.length ?? 0) > 0) && (
          <div className="mt-0.5 flex flex-wrap items-center gap-2">
            {task.scheduledAt && (
              <span className="flex items-center gap-1 text-xs text-muted-foreground">
                <CalendarIcon className="h-3 w-3" />
                {format(new Date(task.scheduledAt), "d MMM", { locale: es })}
              </span>
            )}
            <PriorityBadge priority={task.priority} />
            {task.tags?.map((tag) => (
              <TagBadge key={tag.id} tag={tag} />
            ))}
          </div>
        )}
      </div>

      {/* Acciones en hover */}
      <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7 text-muted-foreground hover:text-foreground"
          onClick={() => setIsEditing(true)}
          aria-label="Editar tarea"
        >
          <Pencil className="h-3.5 w-3.5" />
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
          onAddAbove={() => onAddAbove?.(task)}
          onAddBelow={() => onAddBelow?.(task)}
        >
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-muted-foreground hover:text-foreground"
            aria-label="Más opciones"
          >
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </TaskContextMenu>
      </div>
    </div>
  );
}
