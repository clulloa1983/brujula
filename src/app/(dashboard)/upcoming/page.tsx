"use client";

import { useCallback, useState, useMemo, type Ref } from "react";
import {
  format, addDays, startOfDay, endOfDay, isSameDay, isToday, isTomorrow,
  eachDayOfInterval,
} from "date-fns";
import { es } from "date-fns/locale";
import { CalendarDays, Plus } from "lucide-react";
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
import type { CalendarEvent } from "@prisma/client";

function dayLabel(date: Date): string {
  if (isToday(date)) return "Hoy";
  if (isTomorrow(date)) return "Mañana";
  return format(date, "EEEE", { locale: es });
}

function daySubLabel(date: Date): string {
  return format(date, "d 'de' MMMM", { locale: es });
}

function dayAt9(date: Date): Date {
  const d = new Date(date);
  d.setHours(9, 0, 0, 0);
  return d;
}

interface DayGroupProps {
  date: Date;
  tasks: TaskWithRelations[];
  events: CalendarEvent[];
  projects: ReturnType<typeof useProjects>["projects"];
  isFirst: boolean;
  formOpen?: boolean;
  onFormOpenChange?: (open: boolean) => void;
  anchorRef?: Ref<HTMLDivElement>;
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

function DayGroup({
  date, tasks, events, projects, isFirst,
  formOpen: formOpenProp, onFormOpenChange, anchorRef,
  onComplete, onDelete, onUpdate, onDuplicate, onCreateTask,
}: DayGroupProps) {
  const [internalFormOpen, setInternalFormOpen] = useState(false);
  const isControlled = formOpenProp !== undefined && onFormOpenChange !== undefined;
  const formOpen = isControlled ? formOpenProp : internalFormOpen;
  const setFormOpen = isControlled ? onFormOpenChange : setInternalFormOpen;
  const label = dayLabel(date);
  const sublabel = daySubLabel(date);
  const isDay = isToday(date);
  const hasContent = tasks.length > 0 || events.length > 0;

  return (
    <div className={cn("relative", !isFirst && "mt-8")}>
      <div className="sticky top-0 z-10 -mx-6 flex items-baseline gap-3 bg-background/95 px-6 py-2 backdrop-blur">
        <span
          className={cn(
            "text-sm font-bold capitalize",
            isDay ? "text-primary" : "text-foreground"
          )}
        >
          {label}
        </span>
        <span className="text-xs text-muted-foreground capitalize">{sublabel}</span>
        {hasContent && (
          <span className="ml-auto rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
            {tasks.length + events.length}
          </span>
        )}
      </div>

      {/* Eventos del calendario (se muestran antes de las tareas) */}
      {events.length > 0 && (
        <div className="mt-1 space-y-1.5 mb-2">
          {events.map((event) => (
            <EventCard key={event.id} event={event} compact />
          ))}
        </div>
      )}

      {/* Tareas del día */}
      {tasks.length > 0 && (
        <div className={cn(events.length > 0 && "mt-1")}>
          <TaskList
            tasks={tasks}
            projects={projects}
            onComplete={onComplete}
            onDelete={onDelete}
            onUpdate={onUpdate}
            onDuplicate={onDuplicate}
            onCreateTask={(data) =>
              onCreateTask({ ...data, scheduledAt: data.scheduledAt ?? dayAt9(date) })
            }
          />
        </div>
      )}

      {/* Añadir tarea */}
      <div ref={anchorRef}>
        {formOpen ? (
          <div className="mt-1">
            <TaskForm
              defaultDate={dayAt9(date)}
              onSubmit={async (data) => {
                await onCreateTask({
                  ...data,
                  scheduledAt: data.scheduledAt ?? dayAt9(date),
                });
                setFormOpen(false);
              }}
              onCancel={() => setFormOpen(false)}
            />
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setFormOpen(true)}
            className={cn(
              "group mt-0.5 flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-sm",
              "text-muted-foreground/50 hover:text-muted-foreground transition-colors",
              !hasContent && "mt-1"
            )}
          >
            <Plus className="h-4 w-4 opacity-0 group-hover:opacity-100 transition-opacity" />
            Añadir tarea
          </button>
        )}
      </div>
    </div>
  );
}

export default function UpcomingPage() {
  const {
    tasks, isLoading, createTask, updateTask, completeTask, deleteTask, duplicateTask,
  } = useTasks({ filter: "upcoming", autoFetch: true });
  const { projects } = useProjects({ autoFetch: false });
  const [todayFormOpen, setTodayFormOpen] = useState(false);
  const formAnchorRef = useTaskFormTrigger(useCallback(() => setTodayFormOpen(true), []));

  const days = useMemo(() => {
    const today = startOfDay(new Date());
    return eachDayOfInterval({ start: today, end: addDays(today, 6) });
  }, []);

  // Fetch eventos del rango completo
  const { events, isConnected } = useCalendar({
    from: startOfDay(days[0]),
    to: endOfDay(days[days.length - 1]),
    autoFetch: true,
    autoSync: true,
  });

  // Agrupar tareas por día
  const tasksByDay = useMemo(() => {
    const map = new Map<string, TaskWithRelations[]>();
    for (const day of days) {
      map.set(format(day, "yyyy-MM-dd"), []);
    }
    for (const task of tasks) {
      if (!task.scheduledAt) continue;
      const key = format(new Date(task.scheduledAt), "yyyy-MM-dd");
      if (map.has(key)) {
        map.get(key)!.push(task);
      }
    }
    return map;
  }, [tasks, days]);

  // Agrupar eventos por día
  const eventsByDay = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    for (const day of days) {
      map.set(format(day, "yyyy-MM-dd"), []);
    }
    for (const event of events) {
      for (const day of days) {
        // Un evento se muestra si empieza en ese día, o si es allDay y abarca ese día
        const eventStart = new Date(event.start);
        const eventEnd = new Date(event.end);
        if (isSameDay(eventStart, day) || (event.allDay && eventStart <= day && eventEnd >= day)) {
          const key = format(day, "yyyy-MM-dd");
          map.get(key)!.push(event);
        }
      }
    }
    return map;
  }, [events, days]);

  const totalItems = tasks.length + events.length;

  const handleCreate = async (data: {
    title: string; description?: string; priority?: Priority;
    scheduledAt?: Date | null; projectId?: string | null;
    sectionId?: string | null; tagIds?: string[];
  }) => {
    await createTask(data);
  };

  return (
    <div className="flex h-full flex-col">
      <header className="border-b border-border px-6 py-4">
        <div className="flex items-center gap-2">
          <CalendarDays className="h-5 w-5 text-muted-foreground" />
          <div>
            <h1 className="text-lg font-semibold leading-tight">Próximo</h1>
            <p className="text-xs text-muted-foreground">Próximos 7 días</p>
          </div>
          {totalItems > 0 && (
            <span className="ml-auto rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
              {tasks.length} {tasks.length === 1 ? "tarea" : "tareas"}
              {isConnected && events.length > 0 && ` · ${events.length} eventos`}
            </span>
          )}
        </div>
      </header>

      <div className="flex-1 overflow-auto px-6 py-4">
        <div className="mx-auto max-w-2xl">

          {totalItems === 0 && !isLoading && (
            <EmptyState
              icon={<CalendarIllustration />}
              title="Sin tareas próximas"
              description="Planifica tu semana añadiendo tareas a los próximos días."
              className="py-12"
            />
          )}

          {days.map((day, i) => {
            const key = format(day, "yyyy-MM-dd");
            const dayTasks = tasksByDay.get(key) ?? [];
            const dayEvents = eventsByDay.get(key) ?? [];

            return (
              <DayGroup
                key={key}
                date={day}
                tasks={dayTasks}
                events={dayEvents}
                projects={projects}
                isFirst={i === 0}
                formOpen={i === 0 ? todayFormOpen : undefined}
                onFormOpenChange={i === 0 ? setTodayFormOpen : undefined}
                anchorRef={i === 0 ? formAnchorRef : undefined}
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
