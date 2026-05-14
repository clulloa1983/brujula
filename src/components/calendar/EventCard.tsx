"use client";

import { format } from "date-fns";
import { es } from "date-fns/locale";
import { Pencil } from "lucide-react";
import { cn } from "@/lib/utils";
import { SourceIcon } from "@/components/calendar/SourceIcon";
import type { CalendarEvent } from "@prisma/client";

interface EventCardProps {
  event: CalendarEvent;
  compact?: boolean;
  className?: string;
  onEdit?: (event: CalendarEvent) => void;
}

export function EventCard({ event, compact = false, className, onEdit }: EventCardProps) {
  const color = event.color ?? (event.source === "OUTLOOK" ? "#3b82f6" : event.source === "GOOGLE" ? "#22c55e" : "#808080");

  const startTime = event.allDay
    ? null
    : format(new Date(event.start), "HH:mm", { locale: es });
  const endTime = event.allDay
    ? null
    : format(new Date(event.end), "HH:mm", { locale: es });

  const isLocal = event.source === "LOCAL";

  if (compact) {
    return (
      <div
        className={cn(
          "group flex items-center gap-2 rounded-md px-2.5 py-1.5 text-sm",
          "border-l-2 bg-muted/40 hover:bg-muted/60 transition-colors",
          className
        )}
        style={{ borderLeftColor: color }}
      >
        <SourceIcon source={event.source} className="h-3.5 w-3.5" />
        <span className="flex-1 truncate font-medium">{event.title}</span>
        {startTime && (
          <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
            {startTime}
            {endTime && endTime !== startTime && ` — ${endTime}`}
          </span>
        )}
        {event.allDay && (
          <span className="shrink-0 text-xs text-muted-foreground">Todo el día</span>
        )}
        {isLocal && onEdit && (
          <button
            type="button"
            onClick={() => onEdit(event)}
            className="shrink-0 opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-foreground"
          >
            <Pencil className="h-3 w-3" />
          </button>
        )}
      </div>
    );
  }

  return (
    <div
      className={cn(
        "group flex flex-col gap-0.5 rounded-lg px-3 py-2 text-sm",
        "border-l-2 bg-muted/40",
        isLocal && onEdit && "cursor-pointer hover:bg-muted/60 transition-colors",
        className
      )}
      style={{ borderLeftColor: color }}
      onClick={isLocal && onEdit ? () => onEdit(event) : undefined}
    >
      <div className="flex items-center gap-2">
        <SourceIcon source={event.source} className="h-3.5 w-3.5" />
        <span className="flex-1 font-medium">{event.title}</span>
        {isLocal && onEdit && (
          <Pencil className="h-3 w-3 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground" />
        )}
      </div>
      {startTime && (
        <span className="pl-5 text-xs text-muted-foreground tabular-nums">
          {startTime} — {endTime}
        </span>
      )}
      {event.allDay && (
        <span className="pl-5 text-xs text-muted-foreground">Todo el día</span>
      )}
    </div>
  );
}
