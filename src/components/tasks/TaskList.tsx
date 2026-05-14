"use client";

import { useState, useRef, useCallback } from "react";
import { GripVertical } from "lucide-react";
import { cn } from "@/lib/utils";
import { TaskItem } from "./TaskItem";
import { TaskForm } from "./TaskForm";
import type { TaskWithRelations, Priority, ProjectWithChildren } from "@/types";

interface TaskListProps {
  tasks: TaskWithRelations[];
  projects?: ProjectWithChildren[];
  onComplete: (id: string) => void;
  onDelete: (id: string) => void;
  onUpdate: (id: string, data: Partial<TaskWithRelations>) => Promise<void>;
  onDuplicate: (task: TaskWithRelations) => Promise<void>;
  onCreateTask?: (data: {
    title: string; description?: string; priority?: Priority;
    scheduledAt?: Date | null; projectId?: string | null;
    sectionId?: string | null; tagIds?: string[];
  }) => Promise<unknown>;
  onReorder?: (orderedIds: string[]) => void;
}

interface InsertForm {
  position: "above" | "below";
  referenceId: string;
}

export function TaskList({ tasks, projects = [], onComplete, onDelete, onUpdate, onDuplicate, onCreateTask, onReorder }: TaskListProps) {
  const [insertForm, setInsertForm] = useState<InsertForm | null>(null);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);
  const dragCounter = useRef(0);

  const handleDragStart = useCallback((taskId: string, e: React.DragEvent) => {
    setDraggedId(taskId);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", taskId);
    if (e.currentTarget instanceof HTMLElement) {
      e.currentTarget.style.opacity = "0.4";
    }
  }, []);

  const handleDragEnd = useCallback((e: React.DragEvent) => {
    if (e.currentTarget instanceof HTMLElement) {
      e.currentTarget.style.opacity = "";
    }
    setDraggedId(null);
    setDragOverId(null);
    dragCounter.current = 0;
  }, []);

  const handleDragEnter = useCallback((taskId: string) => {
    dragCounter.current++;
    if (taskId !== draggedId) {
      setDragOverId(taskId);
    }
  }, [draggedId]);

  const handleDragLeave = useCallback(() => {
    dragCounter.current--;
    if (dragCounter.current === 0) {
      setDragOverId(null);
    }
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  }, []);

  const handleDrop = useCallback((targetId: string, e: React.DragEvent) => {
    e.preventDefault();
    dragCounter.current = 0;
    setDragOverId(null);

    if (!draggedId || draggedId === targetId || !onReorder) return;

    const ids = tasks.map((t) => t.id);
    const fromIndex = ids.indexOf(draggedId);
    const toIndex = ids.indexOf(targetId);
    if (fromIndex === -1 || toIndex === -1) return;

    const newIds = [...ids];
    newIds.splice(fromIndex, 1);
    newIds.splice(toIndex, 0, draggedId);
    onReorder(newIds);
  }, [draggedId, tasks, onReorder]);

  if (tasks.length === 0) return null;

  return (
    <div className="divide-y divide-border/40">
      {tasks.map((task) => (
        <div key={task.id}>
          {/* Formulario inline encima */}
          {insertForm?.position === "above" && insertForm.referenceId === task.id && onCreateTask && (
            <div className="py-1">
              <TaskForm
                projectId={task.projectId}
                sectionId={task.sectionId}
                onSubmit={async (data) => { await onCreateTask(data); setInsertForm(null); }}
                onCancel={() => setInsertForm(null)}
              />
            </div>
          )}

          <div
            draggable={!!onReorder}
            onDragStart={(e) => handleDragStart(task.id, e)}
            onDragEnd={handleDragEnd}
            onDragEnter={() => handleDragEnter(task.id)}
            onDragLeave={handleDragLeave}
            onDragOver={handleDragOver}
            onDrop={(e) => handleDrop(task.id, e)}
            className={cn(
              "group/drag relative",
              dragOverId === task.id && draggedId !== task.id &&
                "before:absolute before:inset-x-0 before:top-0 before:h-0.5 before:bg-primary before:content-['']"
            )}
          >
            <div className="flex items-start">
              {onReorder && (
                <div className="flex shrink-0 cursor-grab items-center px-0.5 pt-2.5 opacity-0 transition-opacity group-hover/drag:opacity-60 active:cursor-grabbing">
                  <GripVertical className="h-4 w-4 text-muted-foreground" />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <TaskItem
                  task={task}
                  projects={projects}
                  onComplete={onComplete}
                  onDelete={onDelete}
                  onUpdate={onUpdate}
                  onDuplicate={onDuplicate}
                  onAddAbove={(t) => setInsertForm({ position: "above", referenceId: t.id })}
                  onAddBelow={(t) => setInsertForm({ position: "below", referenceId: t.id })}
                />
              </div>
            </div>
          </div>

          {/* Formulario inline debajo */}
          {insertForm?.position === "below" && insertForm.referenceId === task.id && onCreateTask && (
            <div className="py-1">
              <TaskForm
                projectId={task.projectId}
                sectionId={task.sectionId}
                onSubmit={async (data) => { await onCreateTask(data); setInsertForm(null); }}
                onCancel={() => setInsertForm(null)}
              />
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
