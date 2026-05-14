"use client";

import { useCallback, useState, useMemo } from "react";
import { format, startOfDay, endOfDay, isSameDay } from "date-fns";
import { es } from "date-fns/locale";
import { Sun, Inbox, Hash, Plus, CalendarDays } from "lucide-react";
import { cn } from "@/lib/utils";
import { EmptyState, CalendarIllustration } from "@/components/common/EmptyState";
import { TaskList } from "@/components/tasks/TaskList";
import { TaskForm } from "@/components/tasks/TaskForm";
import { EventCard } from "@/components/calendar/EventCard";
import { useTasks } from "@/hooks/useTasks";
import { useTaskFormTrigger } from "@/hooks/useTaskFormTrigger";
import { useProjects } from "@/hooks/useProjects";
import { useCalendar } from "@/hooks/useCalendar";
import type { TaskWithRelations, Priority } from "@/types";

function getTodayDate() {
  const d = new Date();
  d.setHours(9, 0, 0, 0);
  return d;
}

function groupByProject(tasks: TaskWithRelations[]) {
  const map = new Map<string | null, TaskWithRelations[]>();
  for (const task of tasks) {
    const key = task.projectId ?? null;
    const arr = map.get(key) ?? [];
    arr.push(task);
    map.set(key, arr);
  }
  return map;
}

interface ProjectGroupProps {
  projectId: string | null;
  projectName: string;
  projectColor: string | null;
  tasks: TaskWithRelations[];
  projects: ReturnType<typeof useProjects>["projects"];
  onComplete: (id: string) => void;
  onDelete: (id: string) => void;
  onUpdate: (id: string, data: Partial<TaskWithRelations>) => Promise<void>;
  onDuplicate: (task: TaskWithRelations) => Promise<void>;
  onCreateTask: (data: {
    title: string; description?: string; priority?: Priority;
    scheduledAt?: Date | null; projectId?: string | null;
    sectionId?: string | null; tagIds?: string[];
  }) => Promise<void>;
}

function ProjectGroup({
  projectId, projectName, projectColor, tasks,
  projects, onComplete, onDelete, onUpdate, onDuplicate, onCreateTask,
}: ProjectGroupProps) {
  const [formOpen, setFormOpen] = useState(false);

  return (
    <div className="mb-6">
      <div className="mb-1 flex items-center gap-2 pb-1 border-b border-border">
        {projectId ? (
          <Hash className="h-4 w-4 shrink-0" style={{ color: projectColor ?? "#808080" }} />
        ) : (
          <Inbox className="h-4 w-4 shrink-0 text-muted-foreground" />
        )}
        <span className="text-sm font-semibold">{projectName}</span>
        <span className="ml-auto text-xs text-muted-foreground">{tasks.length}</span>
      </div>

      <TaskList
        tasks={tasks}
        projects={projects}
        onComplete={onComplete}
        onDelete={onDelete}
        onUpdate={onUpdate}
        onDuplicate={onDuplicate}
        onCreateTask={onCreateTask}
      />

      {formOpen ? (
        <div className="mt-1">
          <TaskForm
            projectId={projectId}
            defaultDate={getTodayDate()}
            onSubmit={async (data) => {
              await onCreateTask({ ...data, projectId });
              setFormOpen(false);
            }}
            onCancel={() => setFormOpen(false)}
          />
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setFormOpen(true)}
          className="group mt-0.5 flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-sm text-muted-foreground/60 hover:text-muted-foreground transition-colors"
        >
          <Plus className="h-4 w-4 opacity-0 group-hover:opacity-100 transition-opacity" />
          Añadir tarea
        </button>
      )}
    </div>
  );
}

export default function TodayPage() {
  const today = new Date();
  const {
    tasks, isLoading, createTask, updateTask, completeTask, deleteTask, duplicateTask,
  } = useTasks({ filter: "today", autoFetch: true });
  const { projects } = useProjects({ autoFetch: false });

  // Eventos del día de hoy
  const { events, isConnected } = useCalendar({
    from: startOfDay(today),
    to: endOfDay(today),
    autoFetch: true,
    autoSync: true,
  });

  const todayEvents = useMemo(
    () => events.filter((e) => isSameDay(new Date(e.start), today) || e.allDay),
    [events, today]
  );

  const [topFormOpen, setTopFormOpen] = useState(false);
  const formAnchorRef = useTaskFormTrigger(useCallback(() => setTopFormOpen(true), []));

  const groups = useMemo(() => groupByProject(tasks), [tasks]);

  const groupEntries = useMemo(() => {
    const entries = Array.from(groups.entries());
    return entries.sort(([a], [b]) => {
      if (a === null) return -1;
      if (b === null) return 1;
      return 0;
    });
  }, [groups]);

  const handleCreate = async (data: {
    title: string; description?: string; priority?: Priority;
    scheduledAt?: Date | null; projectId?: string | null;
    sectionId?: string | null; tagIds?: string[];
  }) => {
    await createTask({
      ...data,
      scheduledAt: data.scheduledAt ?? getTodayDate(),
    });
  };

  return (
    <div className="flex h-full flex-col">
      <header className="border-b border-border px-6 py-4">
        <div className="flex items-center gap-2">
          <Sun className="h-5 w-5 text-amber-400" />
          <div>
            <h1 className="text-lg font-semibold leading-tight">Hoy</h1>
            <p className="text-xs text-muted-foreground capitalize">
              {format(today, "EEEE, d 'de' MMMM", { locale: es })}
            </p>
          </div>
          {tasks.length > 0 && (
            <span className="ml-auto rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
              {tasks.length} {tasks.length === 1 ? "tarea" : "tareas"}
            </span>
          )}
        </div>
      </header>

      <div className="flex-1 overflow-auto px-6 py-4">
        <div className="mx-auto max-w-2xl">

          {/* Formulario rápido */}
          <div ref={formAnchorRef}>
            {topFormOpen ? (
              <div className="mb-6">
                <TaskForm
                  defaultDate={getTodayDate()}
                  onSubmit={async (data) => {
                    await handleCreate(data);
                    setTopFormOpen(false);
                  }}
                  onCancel={() => setTopFormOpen(false)}
                />
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setTopFormOpen(true)}
                className="group mb-6 flex w-full items-center gap-2 rounded-lg border border-dashed border-border px-3 py-2.5 text-sm text-muted-foreground/60 hover:border-primary/30 hover:text-muted-foreground transition-colors"
              >
                <Plus className="h-4 w-4 opacity-60 group-hover:opacity-100 transition-opacity" />
                Añadir tarea para hoy
              </button>
            )}
          </div>

          {/* Eventos del calendario (Google) */}
          {isConnected && todayEvents.length > 0 && (
            <div className="mb-6">
              <div className="mb-2 flex items-center gap-2 pb-1 border-b border-border">
                <CalendarDays className="h-4 w-4 shrink-0 text-green-500" />
                <span className="text-sm font-semibold">Eventos</span>
                <span className="ml-auto text-xs text-muted-foreground">{todayEvents.length}</span>
              </div>
              <div className="space-y-1.5">
                {todayEvents.map((event) => (
                  <EventCard key={event.id} event={event} compact />
                ))}
              </div>
            </div>
          )}

          {/* Estado vacío */}
          {tasks.length === 0 && todayEvents.length === 0 && !isLoading && (
            <EmptyState
              icon={<CalendarIllustration />}
              title="¡Día despejado!"
              description="No tienes tareas ni eventos programados para hoy."
            />
          )}

          {/* Grupos por proyecto */}
          {groupEntries.map(([projectId, groupTasks]) => {
            let name = "Bandeja de entrada";
            let color: string | null = null;

            if (projectId !== null) {
              const proj =
                projects.find((p) => p.id === projectId) ??
                projects.flatMap((p) => p.children ?? []).find((c) => c.id === projectId) ??
                groupTasks[0]?.project;
              name = proj?.name ?? "Proyecto";
              color = proj?.color ?? null;
            }

            return (
              <ProjectGroup
                key={projectId ?? "inbox"}
                projectId={projectId}
                projectName={name}
                projectColor={color}
                tasks={groupTasks}
                projects={projects}
                onComplete={completeTask}
                onDelete={deleteTask}
                onUpdate={updateTask}
                onDuplicate={duplicateTask}
                onCreateTask={handleCreate}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}
