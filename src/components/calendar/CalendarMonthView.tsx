"use client";

import { useMemo } from "react";
import {
  format, startOfMonth, endOfMonth, startOfWeek, endOfWeek,
  eachDayOfInterval, isSameMonth, isSameDay, isToday, addDays,
} from "date-fns";
import { cn } from "@/lib/utils";
import { SourceIcon } from "@/components/calendar/SourceIcon";
import type { CalendarEvent } from "@prisma/client";

const DAYS_ES = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

interface DayCellProps {
  date: Date;
  currentMonth: Date;
  events: CalendarEvent[];
  isSelected: boolean;
  onClick: () => void;
}

function getEventColor(event: CalendarEvent) {
  if (event.color) return event.color;
  if (event.source === "OUTLOOK") return "#3b82f6";
  if (event.source === "GOOGLE") return "#22c55e";
  return "#808080";
}

function DayCell({ date, currentMonth, events, isSelected, onClick }: DayCellProps) {
  const isCurrentMonth = isSameMonth(date, currentMonth);
  const isCurrentDay = isToday(date);

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "relative min-h-[100px] w-full border-b border-r border-border p-1.5 text-left",
        "transition-colors hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-1",
        !isCurrentMonth && "opacity-40",
        isSelected && "bg-muted/60",
      )}
    >
      <span
        className={cn(
          "inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-medium",
          isCurrentDay
            ? "bg-primary text-primary-foreground"
            : "text-foreground"
        )}
      >
        {format(date, "d")}
      </span>

      <div className="mt-0.5 space-y-0.5">
        {events.slice(0, 3).map((event) => {
          const color = getEventColor(event);
          return (
            <div
              key={event.id}
              className="flex items-center gap-1 truncate rounded px-1 py-0.5 text-[11px] font-medium leading-tight"
              style={{
                backgroundColor: `${color}20`,
                color,
                borderLeft: `2px solid ${color}`,
              }}
            >
              <SourceIcon source={event.source} className="h-3 w-3 shrink-0" />
              <span className="truncate">
                {event.allDay ? event.title : `${format(new Date(event.start), "HH:mm")} ${event.title}`}
              </span>
            </div>
          );
        })}
        {events.length > 3 && (
          <span className="text-[10px] text-muted-foreground pl-1">
            +{events.length - 3} más
          </span>
        )}
      </div>
    </button>
  );
}

interface CalendarMonthViewProps {
  currentMonth: Date;
  selectedDate: Date | null;
  events: CalendarEvent[];
  onSelectDate: (date: Date) => void;
}

export function CalendarMonthView({
  currentMonth,
  selectedDate,
  events,
  onSelectDate,
}: CalendarMonthViewProps) {
  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const calStart = startOfWeek(monthStart, { weekStartsOn: 1 });
  const calEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });

  const days = useMemo(
    () => eachDayOfInterval({ start: calStart, end: calEnd }),
    [calStart.getTime(), calEnd.getTime()]
  );

  const eventsByDay = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    for (const day of days) {
      map.set(format(day, "yyyy-MM-dd"), []);
    }
    for (const event of events) {
      const eventStart = new Date(event.start);
      const eventEnd = new Date(event.end);

      if (event.allDay) {
        let cursor = new Date(eventStart);
        while (cursor <= eventEnd) {
          const key = format(cursor, "yyyy-MM-dd");
          if (map.has(key)) map.get(key)!.push(event);
          cursor = addDays(cursor, 1);
        }
      } else {
        const key = format(eventStart, "yyyy-MM-dd");
        if (map.has(key)) map.get(key)!.push(event);
      }
    }
    return map;
  }, [events, days]);

  return (
    <div className="flex-1 overflow-auto">
      <div className="grid grid-cols-7 border-b border-border">
        {DAYS_ES.map((day) => (
          <div
            key={day}
            className="border-r border-border py-2 text-center text-xs font-medium text-muted-foreground last:border-r-0"
          >
            {day}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7">
        {days.map((day) => (
          <DayCell
            key={format(day, "yyyy-MM-dd")}
            date={day}
            currentMonth={currentMonth}
            events={eventsByDay.get(format(day, "yyyy-MM-dd")) ?? []}
            isSelected={selectedDate ? isSameDay(day, selectedDate) : false}
            onClick={() => onSelectDate(day)}
          />
        ))}
      </div>
    </div>
  );
}
