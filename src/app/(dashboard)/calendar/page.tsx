"use client";

import { useState, useMemo, useCallback } from "react";
import {
  format, startOfMonth, endOfMonth, startOfWeek, endOfWeek,
  addMonths, subMonths, addWeeks, subWeeks, isSameDay,
} from "date-fns";
import { es } from "date-fns/locale";
import {
  ChevronLeft, ChevronRight, RefreshCw, CalendarDays,
  LayoutGrid, Rows3, Plus,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { CalendarMonthView } from "@/components/calendar/CalendarMonthView";
import { CalendarWeekView } from "@/components/calendar/CalendarWeekView";
import { CalendarSourceFilter, type CalendarSourceType } from "@/components/calendar/CalendarSourceFilter";
import { EventCard } from "@/components/calendar/EventCard";
import { EventFormDialog } from "@/components/calendar/EventFormDialog";
import { useCalendar } from "@/hooks/useCalendar";
import type { CalendarEvent } from "@prisma/client";

type ViewMode = "month" | "week";

export default function CalendarPage() {
  const [viewMode, setViewMode] = useState<ViewMode>("month");
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(new Date());

  const [activeSources, setActiveSources] = useState<Set<CalendarSourceType>>(
    () => new Set<CalendarSourceType>(["GOOGLE", "OUTLOOK", "LOCAL"])
  );

  const [eventFormOpen, setEventFormOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);

  const rangeStart = viewMode === "month"
    ? startOfWeek(startOfMonth(currentDate), { weekStartsOn: 1 })
    : startOfWeek(currentDate, { weekStartsOn: 1 });
  const rangeEnd = viewMode === "month"
    ? endOfWeek(endOfMonth(currentDate), { weekStartsOn: 1 })
    : endOfWeek(currentDate, { weekStartsOn: 1 });

  const {
    events, isConnected, isSyncing, syncEvents,
    googleConnected, outlookConnected, fetchEvents,
  } = useCalendar({
    from: rangeStart,
    to: rangeEnd,
    autoFetch: true,
    autoSync: true,
  });

  const filteredEvents = useMemo(
    () => events.filter((e) => activeSources.has(e.source as CalendarSourceType)),
    [events, activeSources]
  );

  const selectedEvents = useMemo(() => {
    if (!selectedDate) return [];
    return filteredEvents.filter((e) => {
      const eventStart = new Date(e.start);
      const eventEnd = new Date(e.end);
      if (e.allDay) {
        return selectedDate >= new Date(format(eventStart, "yyyy-MM-dd")) &&
               selectedDate <= new Date(format(eventEnd, "yyyy-MM-dd"));
      }
      return isSameDay(eventStart, selectedDate);
    });
  }, [selectedDate, filteredEvents]);

  const toggleSource = useCallback((source: CalendarSourceType) => {
    setActiveSources((prev) => {
      const next = new Set(prev);
      if (next.has(source)) {
        if (next.size > 1) next.delete(source);
      } else {
        next.add(source);
      }
      return next;
    });
  }, []);

  const goToPrev = () => {
    if (viewMode === "month") setCurrentDate(subMonths(currentDate, 1));
    else setCurrentDate(subWeeks(currentDate, 1));
  };

  const goToNext = () => {
    if (viewMode === "month") setCurrentDate(addMonths(currentDate, 1));
    else setCurrentDate(addWeeks(currentDate, 1));
  };

  const goToToday = () => {
    setCurrentDate(new Date());
    setSelectedDate(new Date());
  };

  const handleSelectDate = (date: Date) => {
    setSelectedDate(date);
  };

  const handleDayDoubleClickToWeek = (date: Date) => {
    setCurrentDate(date);
    setSelectedDate(date);
    setViewMode("week");
  };

  const headerTitle = viewMode === "month"
    ? format(currentDate, "MMMM yyyy", { locale: es })
    : (() => {
        const ws = startOfWeek(currentDate, { weekStartsOn: 1 });
        const we = endOfWeek(currentDate, { weekStartsOn: 1 });
        return `${format(ws, "d MMM", { locale: es })} — ${format(we, "d MMM yyyy", { locale: es })}`;
      })();

  const handleCreateEvent = async (data: {
    title: string; start: string; end: string; allDay: boolean; color: string;
  }) => {
    const res = await fetch("/api/calendar/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      toast.error("Error al crear evento");
      return;
    }
    toast.success("Evento creado");
    await fetchEvents();
  };

  const handleUpdateEvent = async (data: {
    title: string; start: string; end: string; allDay: boolean; color: string;
  }) => {
    if (!editingEvent) return;
    const res = await fetch(`/api/calendar/events/${editingEvent.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      toast.error("Error al actualizar evento");
      return;
    }
    toast.success("Evento actualizado");
    setEditingEvent(null);
    await fetchEvents();
  };

  const handleDeleteEvent = async () => {
    if (!editingEvent) return;
    const res = await fetch(`/api/calendar/events/${editingEvent.id}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      toast.error("Error al eliminar evento");
      return;
    }
    toast.success("Evento eliminado");
    setEditingEvent(null);
    await fetchEvents();
  };

  const handleEditEvent = (event: CalendarEvent) => {
    setEditingEvent(event);
  };

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <header className="border-b border-border px-6 py-4">
        <div className="flex items-center gap-3">
          <CalendarDays className="h-5 w-5 text-muted-foreground" />
          <h1 className="text-lg font-semibold capitalize">{headerTitle}</h1>

          <div className="ml-auto flex items-center gap-2">
            {/* Filtro de fuentes */}
            <CalendarSourceFilter
              activeSources={activeSources}
              onToggle={toggleSource}
              googleConnected={googleConnected}
              outlookConnected={outlookConnected}
            />

            <div className="mx-1 h-5 w-px bg-border" />

            {/* Crear evento local */}
            <Button
              variant="ghost"
              size="sm"
              className="gap-1.5 h-8 px-2.5 text-xs"
              onClick={() => {
                setEditingEvent(null);
                setEventFormOpen(true);
              }}
            >
              <Plus className="h-3.5 w-3.5" />
              Evento
            </Button>

            {/* Sincronizar */}
            {isConnected && (
              <Button
                variant="ghost"
                size="sm"
                className="gap-1.5 h-8 px-2.5 text-xs"
                onClick={syncEvents}
                disabled={isSyncing}
              >
                <RefreshCw className={cn("h-3.5 w-3.5", isSyncing && "animate-spin")} />
                {isSyncing ? "Sincronizando…" : "Sync"}
              </Button>
            )}

            <div className="mx-1 h-5 w-px bg-border" />

            {/* Toggle de vista */}
            <div className="flex rounded-md border border-border">
              <Button
                variant="ghost"
                size="sm"
                className={cn(
                  "h-7 w-8 rounded-r-none p-0",
                  viewMode === "month" && "bg-muted text-foreground"
                )}
                onClick={() => setViewMode("month")}
                title="Vista mensual"
              >
                <LayoutGrid className="h-3.5 w-3.5" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className={cn(
                  "h-7 w-8 rounded-l-none border-l border-border p-0",
                  viewMode === "week" && "bg-muted text-foreground"
                )}
                onClick={() => setViewMode("week")}
                title="Vista semanal"
              >
                <Rows3 className="h-3.5 w-3.5" />
              </Button>
            </div>

            {/* Navegación */}
            <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={goToPrev}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="sm" className="h-8 px-2.5 text-xs" onClick={goToToday}>
              Hoy
            </Button>
            <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={goToNext}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Vista principal */}
        {viewMode === "month" ? (
          <CalendarMonthView
            currentMonth={currentDate}
            selectedDate={selectedDate}
            events={filteredEvents}
            onSelectDate={handleSelectDate}
          />
        ) : (
          <CalendarWeekView
            currentDate={currentDate}
            selectedDate={selectedDate}
            events={filteredEvents}
            onSelectDate={handleSelectDate}
          />
        )}

        {/* Panel lateral: detalle del día seleccionado */}
        {selectedDate && (
          <aside className="w-72 shrink-0 border-l border-border overflow-auto">
            <div className="px-4 py-3 border-b border-border">
              <p className="text-sm font-semibold capitalize">
                {format(selectedDate, "EEEE d 'de' MMMM", { locale: es })}
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">
                {selectedEvents.length === 0
                  ? "Sin eventos"
                  : `${selectedEvents.length} ${selectedEvents.length === 1 ? "evento" : "eventos"}`}
              </p>
            </div>
            <div className="p-3 space-y-2">
              {selectedEvents.length === 0 && (
                <div className="text-center py-6">
                  <p className="text-xs text-muted-foreground mb-3">
                    No hay eventos este día
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-1.5 text-xs"
                    onClick={() => {
                      setEditingEvent(null);
                      setEventFormOpen(true);
                    }}
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Crear evento
                  </Button>
                </div>
              )}
              {selectedEvents.map((event) => (
                <EventCard
                  key={event.id}
                  event={event}
                  onEdit={handleEditEvent}
                />
              ))}
            </div>

            {/* Enlace para ir a vista semanal */}
            {viewMode === "month" && (
              <div className="border-t border-border px-4 py-2">
                <button
                  type="button"
                  onClick={() => handleDayDoubleClickToWeek(selectedDate)}
                  className="text-xs text-primary hover:underline underline-offset-4"
                >
                  Ver semana →
                </button>
              </div>
            )}
          </aside>
        )}
      </div>

      {/* Diálogo crear evento */}
      <EventFormDialog
        open={eventFormOpen && !editingEvent}
        onOpenChange={setEventFormOpen}
        defaultDate={selectedDate}
        onSubmit={handleCreateEvent}
      />

      {/* Diálogo editar evento */}
      {editingEvent && (
        <EventFormDialog
          open={!!editingEvent}
          onOpenChange={(open) => { if (!open) setEditingEvent(null); }}
          initialData={{
            id: editingEvent.id,
            title: editingEvent.title,
            start: new Date(editingEvent.start),
            end: new Date(editingEvent.end),
            allDay: editingEvent.allDay,
            color: editingEvent.color,
          }}
          onSubmit={handleUpdateEvent}
          onDelete={handleDeleteEvent}
        />
      )}
    </div>
  );
}
