"use client";

import { useState, useEffect, useCallback } from "react";
import { Pencil, Loader2, ListFilter } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/common/EmptyState";
import { TaskList } from "@/components/tasks/TaskList";
import { useProjects } from "@/hooks/useProjects";
import { useUndoAction } from "@/hooks/useUndoAction";
import type { Filter, TaskWithRelations, Priority } from "@/types";
import type { FilterQuery } from "@/hooks/useFilters";

interface FilterResultsViewProps {
  filter: Filter;
  onEdit: () => void;
}

export function FilterResultsView({ filter, onEdit }: FilterResultsViewProps) {
  const [tasks, setTasks] = useState<TaskWithRelations[]>([]);
  const [loading, setLoading] = useState(false);
  const { projects } = useProjects({ autoFetch: false });
  const { showUndo } = useUndoAction();

  const query = filter.query as FilterQuery;

  const fetchResults = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/tasks/filter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(query),
      });
      if (!res.ok) throw new Error();
      setTasks(await res.json());
    } catch {
      console.error("Error al aplicar filtro");
    } finally {
      setLoading(false);
    }
  }, [query]);

  useEffect(() => {
    fetchResults();
  }, [fetchResults]);

  const handleComplete = async (id: string) => {
    const original = tasks.find((t) => t.id === id);
    if (!original) return;

    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, status: "DONE" as const } : t)));

    showUndo({
      message: "Tarea completada",
      onUndo: async () => {
        setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, status: "TODO" as const } : t)));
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

  const handleDelete = async (id: string) => {
    const original = tasks.find((t) => t.id === id);
    if (!original) return;

    setTasks((prev) => prev.filter((t) => t.id !== id));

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
          setTasks((prev) => [...prev, restored]);
        }
      },
    });

    await fetch(`/api/tasks/${id}`, { method: "DELETE" });
  };

  const handleUpdate = async (id: string, data: Partial<TaskWithRelations>) => {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, ...data } : t)));
    await fetch(`/api/tasks/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
  };

  const handleDuplicate = async (task: TaskWithRelations) => {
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
    setTasks((prev) => [...prev, duplicate]);
  };

  // No se crean tareas directamente en la vista de filtros
  const handleCreateTask = async () => {};

  const color = filter.color ?? "#808080";

  // Describir el filtro activo
  const queryParts: string[] = [];
  if (query.priority?.length) queryParts.push(`Prioridad: ${query.priority.join(", ")}`);
  if (query.tags?.length) queryParts.push(`${query.tags.length} etiqueta(s)`);
  if (query.project) queryParts.push(`Proyecto: ${query.project === "inbox" ? "Bandeja" : "específico"}`);
  if (query.status?.length) queryParts.push(`Estado: ${query.status.join(", ")}`);
  if (query.search) queryParts.push(`Texto: "${query.search}"`);

  const activeTasks = tasks.filter((t) => t.status !== "DONE");

  return (
    <div>
      {/* Header del filtro */}
      <div className="mb-4 flex items-center gap-3 pb-3 border-b border-border">
        <span
          className="flex h-8 w-8 items-center justify-center rounded-lg text-white text-sm font-bold"
          style={{ backgroundColor: color }}
        >
          <ListFilter className="h-4 w-4" />
        </span>
        <div className="flex-1 min-w-0">
          <h2 className="text-sm font-semibold">{filter.name}</h2>
          {queryParts.length > 0 && (
            <p className="text-xs text-muted-foreground truncate">
              {queryParts.join(" · ")}
            </p>
          )}
        </div>
        <Button
          variant="ghost"
          size="sm"
          className="h-7 gap-1.5 text-xs shrink-0"
          onClick={onEdit}
        >
          <Pencil className="h-3 w-3" />
          Editar
        </Button>
      </div>

      {/* Resultados */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      ) : activeTasks.length === 0 ? (
        <EmptyState
          title="Sin resultados"
          description="No hay tareas que coincidan con este filtro."
        />
      ) : (
        <div>
          <p className="mb-2 text-xs text-muted-foreground">
            {activeTasks.length} {activeTasks.length === 1 ? "tarea" : "tareas"}
          </p>
          <TaskList
            tasks={activeTasks}
            projects={projects}
            onComplete={handleComplete}
            onDelete={handleDelete}
            onUpdate={handleUpdate}
            onDuplicate={handleDuplicate}
            onCreateTask={handleCreateTask}
          />
        </div>
      )}
    </div>
  );
}
