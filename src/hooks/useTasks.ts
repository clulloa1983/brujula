"use client";

import { useEffect, useCallback } from "react";
import { useTaskStore } from "@/store/taskStore";
import { useUndoAction } from "./useUndoAction";
import type { TaskWithRelations, Priority } from "@/types";

interface UseTasksOptions {
  projectId?: string | null;
  filter?: "today" | "upcoming";
  autoFetch?: boolean;
}

export function useTasks({ projectId, filter, autoFetch = true }: UseTasksOptions = {}) {
  const { tasks, setTasks, addTask, updateTask, removeTask, isLoading, setLoading } =
    useTaskStore();
  const { showUndo } = useUndoAction();

  const fetchTasks = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filter === "today") {
        params.set("today", "true");
      } else if (filter === "upcoming") {
        params.set("upcoming", "true");
      } else if (projectId !== undefined) {
        params.set("projectId", projectId ?? "inbox");
      }
      const res = await fetch(`/api/tasks?${params}`);
      if (!res.ok) throw new Error();
      const data: TaskWithRelations[] = await res.json();
      setTasks(data);
    } catch {
      console.error("Error al cargar tareas");
    } finally {
      setLoading(false);
    }
  }, [projectId, filter, setTasks, setLoading]);

  useEffect(() => {
    if (autoFetch) fetchTasks();
  }, [autoFetch, fetchTasks]);

  // Crear tarea
  const createTask = async (data: {
    title: string;
    description?: string;
    priority?: Priority;
    scheduledAt?: Date | null;
    projectId?: string | null;
    sectionId?: string | null;
    tagIds?: string[];
  }) => {
    const res = await fetch("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error("Error al crear tarea");
    const task: TaskWithRelations = await res.json();
    addTask(task);
    return task;
  };

  // Actualizar cualquier campo de una tarea
  const updateTaskData = async (id: string, data: Partial<TaskWithRelations>) => {
    updateTask(id, data);
    await fetch(`/api/tasks/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
  };

  // Completar tarea con deshacer
  const completeTask = async (id: string) => {
    const original = tasks.find((t) => t.id === id);
    if (!original) return;

    updateTask(id, { status: "DONE" });

    showUndo({
      message: "Tarea completada",
      onUndo: async () => {
        updateTask(id, { status: "TODO" });
        await fetch(`/api/tasks/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: "TODO" }),
        });
      },
    });

    await fetch(`/api/tasks/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "DONE" }),
    });
  };

  // Eliminar tarea con deshacer
  const deleteTask = async (id: string) => {
    const original = tasks.find((t) => t.id === id);
    if (!original) return;

    removeTask(id);

    showUndo({
      message: "Tarea eliminada",
      onUndo: async () => {
        const res = await fetch("/api/tasks", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: original.title,
            description: original.description,
            priority: original.priority,
            scheduledAt: original.scheduledAt,
            projectId: original.projectId,
            sectionId: original.sectionId,
          }),
        });
        if (res.ok) {
          const restored: TaskWithRelations = await res.json();
          addTask(restored);
        }
      },
    });

    await fetch(`/api/tasks/${id}`, { method: "DELETE" });
  };

  // Duplicar tarea
  const duplicateTask = async (task: TaskWithRelations) => {
    const res = await fetch("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: `${task.title} (copia)`,
        description: task.description,
        priority: task.priority,
        scheduledAt: task.scheduledAt,
        projectId: task.projectId,
        sectionId: task.sectionId,
        tagIds: task.tags?.map((t) => t.id) ?? [],
      }),
    });
    if (!res.ok) return;
    const duplicate: TaskWithRelations = await res.json();
    addTask(duplicate);
  };

  const reorderTasks = async (orderedIds: string[]) => {
    const reordered = orderedIds
      .map((id) => tasks.find((t) => t.id === id))
      .filter(Boolean) as TaskWithRelations[];
    setTasks(reordered);

    await fetch("/api/tasks/reorder", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderedIds }),
    });
  };

  const activeTasks = tasks.filter((t) => t.status !== "DONE");

  return {
    tasks: activeTasks,
    allTasks: tasks,
    isLoading,
    fetchTasks,
    createTask,
    updateTask: updateTaskData,
    completeTask,
    deleteTask,
    duplicateTask,
    reorderTasks,
  };
}
