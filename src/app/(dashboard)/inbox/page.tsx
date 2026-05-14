"use client";

import { useCallback, useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TaskForm } from "@/components/tasks/TaskForm";
import { TaskList } from "@/components/tasks/TaskList";
import { EmptyState, InboxIllustration } from "@/components/common/EmptyState";
import { useTasks } from "@/hooks/useTasks";
import { useTaskFormTrigger } from "@/hooks/useTaskFormTrigger";
import { useProjectStore } from "@/store/projectStore";
import type { TaskWithRelations } from "@/types";

export default function InboxPage() {
  const [showForm, setShowForm] = useState(false);
  const formAnchorRef = useTaskFormTrigger(useCallback(() => setShowForm(true), []));
  const { projects } = useProjectStore();
  const {
    tasks, isLoading,
    createTask, completeTask, deleteTask, updateTask, duplicateTask, reorderTasks,
  } = useTasks({ projectId: "inbox" });

  const handleSubmit = async (data: Parameters<typeof createTask>[0]) => {
    await createTask(data);
    setShowForm(false);
  };

  const handleUpdate = async (id: string, data: Partial<TaskWithRelations>) => {
    await updateTask(id, data);
  };

  return (
    <div className="flex h-full flex-col">
      <header className="border-b border-border px-6 py-4">
        <h1 className="text-lg font-semibold">Bandeja de entrada</h1>
      </header>

      <div className="flex-1 overflow-auto px-6 py-4">
        <div className="mx-auto max-w-2xl space-y-3">
          {/* Formulario inline */}
          <div ref={formAnchorRef}>
            {showForm ? (
              <TaskForm
                projectId={null}
                onSubmit={handleSubmit}
                onCancel={() => setShowForm(false)}
              />
            ) : (
              <button
                onClick={() => setShowForm(true)}
                className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              >
                <Plus className="h-4 w-4 text-primary" />
                Añadir tarea
              </button>
            )}
          </div>

          {/* Lista */}
          {isLoading ? (
            <div className="space-y-2 pt-2">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-9 animate-pulse rounded-md bg-muted" />
              ))}
            </div>
          ) : tasks.length === 0 && !showForm ? (
            <EmptyState
              icon={<InboxIllustration />}
              title="Captura ahora, planifica después"
              description="Las tareas sin proyecto aparecen aquí."
              action={
                <Button variant="outline" size="sm" onClick={() => setShowForm(true)}>
                  <Plus className="mr-2 h-4 w-4" />
                  Añadir tarea
                </Button>
              }
            />
          ) : (
            <TaskList
              tasks={tasks}
              projects={projects}
              onComplete={completeTask}
              onDelete={deleteTask}
              onUpdate={handleUpdate}
              onDuplicate={duplicateTask}
              onCreateTask={createTask}
              onReorder={reorderTasks}
            />
          )}
        </div>
      </div>
    </div>
  );
}
