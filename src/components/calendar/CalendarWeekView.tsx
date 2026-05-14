"use client";

import { useMemo } from "react";
import {
  format, startOfWeek, endOfWeek, eachDayOfInterval,
  isSameDay, isToday, getHours, getMinutes, differenceInMinutes,
} from "date-fns";
import { es } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { SourceIcon } from "@/components/calendar/SourceIcon";
import type { CalendarEvent } from "@prisma/client";

const HOUR_HEIGHT = 60;
const HOURS = Array.from({ length: 24 }, (_, i) => i);
const DAYS_ES_FULL = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

function getEventColor(event: CalendarEvent) {
  if (event.color) return event.color;
  if (event.source === "OUTLOOK") return "#3b82f6";
  if (event.source === "GOOGLE") return "#22c55e";
  return "#808080";
}

interface TimeEventProps {
  event: CalendarEvent;
  dayStart: Date;
}

function TimeEvent({ event, dayStart }: TimeEventProps) {
  const start = new Date(event.start);
  const end = new Date(event.end);
  const color = getEventColor(event);

  const startMinutes = differenceInMinutes(start, dayStart);
  const duration = Math.max(differenceInMinutes(end, start), 30);

  const top = (startMinutes / 60) * HOUR_HEIGHT;
  const height = (duration / 60) * HOUR_HEIGHT;

  return (
    <div
      className="absolute left-1 right-1 overflow-hidden rounded px-1.5 py-0.5 text-[11px] leading-tight cursor-default"
      style={{
        top: `${top}px`,
        height: `${Math.max(height, 20)}px`,
        backgroundColor: `${color}25`,
        borderLeft: `3px solid ${color}`,
        color,
      }}
    >
      <div className="flex items-center gap-1 font-medium">
        <SourceIcon source={event.source} className="h-3 w-3 shrink-0" />
        <span className="truncate">{event.title}</span>
      </div>
      {height > 30 && (
        <span className="text-[10px] opacity-80 tabular-nums">
          {format(start, "HH:mm")} — {format(end, "HH:mm")}
        </span>
      )}
    </div>
  );
}

interface CalendarWeekViewProps {
  currentDate: Date;
  selectedDate: Date | null;
  events: CalendarEvent[];
  onSelectDate: (date: Date) => void;
}

export function CalendarWeekView({
  currentDate,
  selectedDate,
  events,
  onSelectDate,
}: CalendarWeekViewProps) {
  const weekStart = startOfWeek(currentDate, { weekStartsOn: 1 });
  const weekEnd = endOfWeek(currentDate, { weekStartsOn: 1 });

  const days = useMemo(
    () => eachDayOfInterval({ start: weekStart, end: weekEnd }),
    [weekStart.getTime(), weekEnd.getTime()]
  );

  const { allDayEvents, timedEventsByDay } = useMemo(() => {
    const allDay: { event: CalendarEvent; dayKeys: string[] }[] = [];
    const timed = new Map<string, CalendarEvent[]>();

    for (const day of days) {
      timed.set(format(day, "yyyy-MM-dd"), []);
    }

    for (const event of events) {
      if (event.allDay) {
        const dayKeys: string[] = [];
        for (const day of days) {
          const eventStart = new Date(event.start);
          const eventEnd = new Date(event.end);
          if (day >= eventStart && day <= eventEnd) {
            dayKeys.push(format(day, "yyyy-MM-dd"));
          }
        }
        if (dayKeys.length > 0) allDay.push({ event, dayKeys });
      } else {
        const eventStart = new Date(event.start);
        const key = format(eventStart, "yyyy-MM-dd");
        if (timed.has(key)) timed.get(key)!.push(event);
      }
    }

    return { allDayEvents: allDay, timedEventsByDay: timed };
  }, [events, days]);

  const hasAllDay = allDayEvents.length > 0;

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      {/* Header con días de la semana */}
      <div className="flex border-b border-border">
        <div className="w-16 shrink-0" />
        {days.map((day, i) => {
          const isCurrentDay = isToday(day);
          const isSelected = selectedDate ? isSameDay(day, selectedDate) : false;
          return (
            <button
              key={format(day, "yyyy-MM-dd")}
              type="button"
              onClick={() => onSelectDate(day)}
              className={cn(
                "flex-1 border-r border-border py-2 text-center last:border-r-0",
                "hover:bg-muted/40 transition-colors",
                isSelected && "bg-muted/60",
              )}
            >
              <span className="text-xs font-medium text-muted-foreground">
                {DAYS_ES_FULL[i]}
              </span>
              <span
                className={cn(
                  "mx-auto mt-0.5 flex h-7 w-7 items-center justify-center rounded-full text-sm font-semibold",
                  isCurrentDay
                    ? "bg-primary text-primary-foreground"
                    : "text-foreground"
                )}
              >
                {format(day, "d")}
              </span>
            </button>
          );
        })}
      </div>

      {/* Eventos de día completo */}
      {hasAllDay && (
        <div className="flex border-b border-border bg-muted/20">
          <div className="flex w-16 shrink-0 items-center justify-center text-[10px] text-muted-foreground">
            Todo el día
          </div>
          {days.map((day) => {
            const key = format(day, "yyyy-MM-dd");
            const dayAllDay = allDayEvents.filter((a) => a.dayKeys.includes(key));
            return (
              <div key={key} className="flex-1 border-r border-border p-1 last:border-r-0">
                {dayAllDay.map(({ event }) => {
                  const color = getEventColor(event);
                  return (
                    <div
                      key={event.id}
                      className="mb-0.5 flex items-center gap-1 truncate rounded px-1.5 py-0.5 text-[11px] font-medium"
                      style={{
                        backgroundColor: `${color}25`,
                        color,
                        borderLeft: `2px solid ${color}`,
                      }}
                    >
                      <SourceIcon source={event.source} className="h-3 w-3 shrink-0" />
                      <span className="truncate">{event.title}</span>
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      )}

      {/* Grid horario */}
      <div className="flex flex-1 overflow-auto">
        {/* Columna de horas */}
        <div className="w-16 shrink-0">
          {HOURS.map((hour) => (
            <div
              key={hour}
              className="relative border-b border-border"
              style={{ height: `${HOUR_HEIGHT}px` }}
            >
              <span className="absolute -top-2.5 right-2 text-[10px] text-muted-foreground tabular-nums">
                {hour.toString().padStart(2, "0")}:00
              </span>
            </div>
          ))}
        </div>

        {/* Columnas de días */}
        {days.map((day) => {
          const key = format(day, "yyyy-MM-dd");
          const dayEvents = timedEventsByDay.get(key) ?? [];
          const isCurrentDay = isToday(day);
          const dayStart = new Date(day);
          dayStart.setHours(0, 0, 0, 0);

          const now = new Date();
          const showNowLine = isCurrentDay;
          const nowMinutes = getHours(now) * 60 + getMinutes(now);
          const nowTop = (nowMinutes / 60) * HOUR_HEIGHT;

          return (
            <div
              key={key}
              className={cn(
                "relative flex-1 border-r border-border last:border-r-0",
                isCurrentDay && "bg-primary/[0.03]",
              )}
            >
              {HOURS.map((hour) => (
                <div
                  key={hour}
                  className="border-b border-border"
                  style={{ height: `${HOUR_HEIGHT}px` }}
                />
              ))}

              {dayEvents.map((event) => (
                <TimeEvent key={event.id} event={event} dayStart={dayStart} />
              ))}

              {showNowLine && (
                <div
                  className="pointer-events-none absolute left-0 right-0 z-10"
                  style={{ top: `${nowTop}px` }}
                >
                  <div className="flex items-center">
                    <div className="h-2.5 w-2.5 rounded-full bg-red-500" />
                    <div className="h-[2px] flex-1 bg-red-500" />
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
