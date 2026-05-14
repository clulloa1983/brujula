"use client";

import { useState } from "react";
import {
  startOfMonth, endOfMonth, startOfWeek, endOfWeek,
  eachDayOfInterval, isSameDay, isSameMonth, isToday,
  format, addMonths, subMonths,
} from "date-fns";
import { es } from "date-fns/locale";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { PRIORITY_CONFIG } from "@/types";
import type { TaskWithRelations } from "@/types";

const WEEKDAY_NAMES = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

interface ProjectCalendarProps {
  tasks: TaskWithRelations[];
  onSelectDay?: (date: Date) => void;
}

export function ProjectCalendar({ tasks, onSelectDay }: ProjectCalendarProps) {
  const [currentMonth, setCurrentMonth] = useState(() => startOfMonth(new Date()));

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  // Semana empieza el lunes (weekStartsOn: 1)
  const calStart = startOfWeek(monthStart, { weekStartsOn: 1 });
  const calEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });

  const days = eachDayOfInterval({ start: calStart, end: calEnd });

  // Tareas con scheduledAt agrupadas por día
  const tasksByDay = (day: Date) =>
    tasks.filter(
      (t) => t.scheduledAt && isSameDay(new Date(t.scheduledAt), day)
    );

  return (
    <div className="flex h-full flex-col px-6 py-4">
      {/* Navegación de mes */}
      <div className="mb-4 flex items-center justify-between">
        <Button
          variant="ghost" size="icon" className="h-8 w-8"
          onClick={() => setCurrentMonth((m) => subMonths(m, 1))}
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>

        <h2 className="text-base font-semibold capitalize">
          {format(currentMonth, "MMMM yyyy", { locale: es })}
        </h2>

        <Button
          variant="ghost" size="icon" className="h-8 w-8"
          onClick={() => setCurrentMonth((m) => addMonths(m, 1))}
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>

      {/* Grid del calendario */}
      <div className="flex-1 overflow-auto">
        {/* Cabeceras días de la semana */}
        <div className="mb-1 grid grid-cols-7 gap-px">
          {WEEKDAY_NAMES.map((name) => (
            <div key={name} className="py-1 text-center text-xs font-medium text-muted-foreground">
              {name}
            </div>
          ))}
        </div>

        {/* Celdas de días */}
        <div className="grid grid-cols-7 gap-px rounded-lg border border-border bg-border overflow-hidden">
          {days.map((day) => {
            const dayTasks = tasksByDay(day);
            const isCurrentMonth = isSameMonth(day, currentMonth);
            const dayIsToday = isToday(day);

            return (
              <div
                key={day.toISOString()}
                onClick={() => onSelectDay?.(day)}
                className={cn(
                  "min-h-[90px] bg-background p-1.5 transition-colors",
                  isCurrentMonth ? "cursor-pointer hover:bg-accent/50" : "cursor-default",
                  !isCurrentMonth && "bg-muted/20"
                )}
              >
                {/* Número del día */}
                <div className="mb-1 flex justify-end">
                  <span
                    className={cn(
                      "flex h-6 w-6 items-center justify-center rounded-full text-xs font-medium",
                      dayIsToday && "bg-primary text-primary-foreground",
                      !isCurrentMonth && "text-muted-foreground/40",
                      !dayIsToday && isCurrentMonth && "text-foreground"
                    )}
                  >
                    {format(day, "d")}
                  </span>
                </div>

                {/* Tareas del día */}
                <div className="space-y-0.5">
                  {dayTasks.slice(0, 3).map((task) => {
                    const cfg = PRIORITY_CONFIG[task.priority];
                    return (
                      <div
                        key={task.id}
                        title={task.title}
                        className="truncate rounded px-1 py-0.5 text-xs leading-tight"
                        style={{
                          backgroundColor: cfg.color + "22",
                          color: cfg.color === "#9ca3af" ? "var(--foreground)" : cfg.color,
                          borderLeft: `2px solid ${cfg.color}`,
                        }}
                      >
                        {task.title}
                      </div>
                    );
                  })}
                  {dayTasks.length > 3 && (
                    <div className="px-1 text-xs text-muted-foreground">
                      +{dayTasks.length - 3} más
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
