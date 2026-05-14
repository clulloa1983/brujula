"use client";

import { useState } from "react";
import { format } from "date-fns";
import { CalendarPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";

const EVENT_COLORS = [
  { name: "Gris", value: "#808080" },
  { name: "Rojo", value: "#ef4444" },
  { name: "Naranja", value: "#f97316" },
  { name: "Amarillo", value: "#eab308" },
  { name: "Verde", value: "#22c55e" },
  { name: "Azul", value: "#3b82f6" },
  { name: "Violeta", value: "#8b5cf6" },
  { name: "Rosa", value: "#ec4899" },
];

interface EventFormData {
  title: string;
  start: string;
  end: string;
  allDay: boolean;
  color: string;
}

interface EventFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultDate?: Date | null;
  initialData?: {
    id: string;
    title: string;
    start: Date;
    end: Date;
    allDay: boolean;
    color: string | null;
  };
  onSubmit: (data: EventFormData) => Promise<void>;
  onDelete?: () => Promise<void>;
}

function toLocalDatetime(date: Date) {
  const offset = date.getTimezoneOffset();
  const local = new Date(date.getTime() - offset * 60000);
  return local.toISOString().slice(0, 16);
}

function toLocalDate(date: Date) {
  return format(date, "yyyy-MM-dd");
}

export function EventFormDialog({
  open,
  onOpenChange,
  defaultDate,
  initialData,
  onSubmit,
  onDelete,
}: EventFormDialogProps) {
  const isEdit = !!initialData;

  const [title, setTitle] = useState(initialData?.title ?? "");
  const [allDay, setAllDay] = useState(initialData?.allDay ?? false);
  const [color, setColor] = useState(initialData?.color ?? "#3b82f6");
  const [submitting, setSubmitting] = useState(false);

  const baseDate = initialData?.start ?? defaultDate ?? new Date();
  const endDate = initialData?.end ?? new Date(baseDate.getTime() + 60 * 60 * 1000);

  const [startDatetime, setStartDatetime] = useState(toLocalDatetime(baseDate));
  const [endDatetime, setEndDatetime] = useState(toLocalDatetime(endDate));
  const [startDate, setStartDate] = useState(toLocalDate(baseDate));
  const [endDateVal, setEndDateVal] = useState(toLocalDate(endDate));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    setSubmitting(true);
    try {
      const data: EventFormData = {
        title: title.trim(),
        start: allDay ? `${startDate}T00:00:00` : startDatetime,
        end: allDay ? `${endDateVal}T23:59:59` : endDatetime,
        allDay,
        color,
      };
      await onSubmit(data);
      onOpenChange(false);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!onDelete) return;
    setSubmitting(true);
    try {
      await onDelete();
      onOpenChange(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CalendarPlus className="h-4 w-4" />
            {isEdit ? "Editar evento" : "Nuevo evento"}
          </DialogTitle>
          <DialogDescription>
            {isEdit ? "Modifica los datos del evento local" : "Crea un evento en el calendario local"}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="event-title">Título</Label>
            <Input
              id="event-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Nombre del evento"
              autoFocus
            />
          </div>

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="all-day"
              checked={allDay}
              onChange={(e) => setAllDay(e.target.checked)}
              className="h-4 w-4 rounded border-border accent-primary"
            />
            <Label htmlFor="all-day" className="text-sm font-normal cursor-pointer">
              Todo el día
            </Label>
          </div>

          {allDay ? (
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="start-date">Inicio</Label>
                <Input
                  id="start-date"
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="end-date">Fin</Label>
                <Input
                  id="end-date"
                  type="date"
                  value={endDateVal}
                  onChange={(e) => setEndDateVal(e.target.value)}
                />
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="start-datetime">Inicio</Label>
                <Input
                  id="start-datetime"
                  type="datetime-local"
                  value={startDatetime}
                  onChange={(e) => setStartDatetime(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="end-datetime">Fin</Label>
                <Input
                  id="end-datetime"
                  type="datetime-local"
                  value={endDatetime}
                  onChange={(e) => setEndDatetime(e.target.value)}
                />
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <Label>Color</Label>
            <div className="flex gap-2">
              {EVENT_COLORS.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  onClick={() => setColor(c.value)}
                  className="h-6 w-6 rounded-full transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  style={{
                    backgroundColor: c.value,
                    outline: color === c.value ? `2px solid ${c.value}` : "none",
                    outlineOffset: "2px",
                  }}
                  title={c.name}
                />
              ))}
            </div>
          </div>

          <DialogFooter>
            {isEdit && onDelete && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="text-destructive hover:text-destructive mr-auto"
                onClick={handleDelete}
                disabled={submitting}
              >
                Eliminar
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              disabled={submitting}
            >
              Cancelar
            </Button>
            <Button type="submit" size="sm" disabled={submitting || !title.trim()}>
              {isEdit ? "Guardar" : "Crear evento"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
