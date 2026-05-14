import type {
  Project,
  Section,
  Task,
  Tag,
  Note,
  CalendarEvent,
  CalendarToken,
  Filter,
  ProjectType,
  ProjectView,
  TaskStatus,
  Priority,
  CalendarSource,
} from "@prisma/client";

// Re-exportar tipos de Prisma
export type {
  Project,
  Section,
  Task,
  Tag,
  Note,
  CalendarEvent,
  CalendarToken,
  Filter,
  ProjectType,
  ProjectView,
  TaskStatus,
  Priority,
  CalendarSource,
};

// Proyectos con relaciones anidadas
export type ProjectWithChildren = Project & {
  children?: ProjectWithChildren[];
  _count?: { tasks: number };
};

// Tarea con sus relaciones
export type TaskWithRelations = Task & {
  project?: Project | null;
  section?: Section | null;
  tags?: Tag[];
};

// Nota con sus relaciones
export type NoteWithRelations = Note & {
  project?: Project | null;
  tags?: Tag[];
};

// Evento de calendario con relaciones
export type CalendarEventWithRelations = CalendarEvent & {
  project?: Project | null;
};

// Colores disponibles para proyectos
export const PROJECT_COLORS: { name: string; value: string }[] = [
  { name: "Carbón", value: "#374151" },
  { name: "Rojo", value: "#ef4444" },
  { name: "Naranja", value: "#f97316" },
  { name: "Amarillo", value: "#eab308" },
  { name: "Verde lima", value: "#84cc16" },
  { name: "Verde", value: "#22c55e" },
  { name: "Menta", value: "#10b981" },
  { name: "Turquesa", value: "#14b8a6" },
  { name: "Celeste", value: "#38bdf8" },
  { name: "Azul", value: "#3b82f6" },
  { name: "Uva", value: "#6366f1" },
  { name: "Violeta", value: "#8b5cf6" },
  { name: "Lavanda", value: "#a855f7" },
  { name: "Magenta", value: "#ec4899" },
  { name: "Salmón", value: "#f43f5e" },
  { name: "Gris", value: "#808080" },
];

// Colores y etiquetas de prioridades
export const PRIORITY_CONFIG: Record<
  Priority,
  { label: string; color: string; bg: string }
> = {
  P1: { label: "Urgente", color: "#ef4444", bg: "bg-red-500" },
  P2: { label: "Alta", color: "#f97316", bg: "bg-orange-500" },
  P3: { label: "Media", color: "#3b82f6", bg: "bg-blue-500" },
  P4: { label: "Sin prioridad", color: "#9ca3af", bg: "bg-gray-400" },
};
