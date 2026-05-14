"use client";

import { useState } from "react";
import {
  Calendar, Flag, FolderOpen, Copy, Link, Trash2,
  Plus, Pencil, CalendarX,
} from "lucide-react";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuSeparator, DropdownMenuSub, DropdownMenuSubContent,
  DropdownMenuSubTrigger, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { PRIORITY_CONFIG } from "@/types";
import type { Priority, TaskWithRelations, ProjectWithChildren } from "@/types";

interface TaskContextMenuProps {
  task: TaskWithRelations;
  projects: ProjectWithChildren[];
  children: React.ReactNode;
  onEdit: () => void;
  onDelete: () => void;
  onDuplicate: () => void;
  onSetDate: (date: Date | null) => void;
  onSetPriority: (priority: Priority) => void;
  onMoveToProject: (projectId: string | null) => void;
  onAddAbove?: () => void;
  onAddBelow?: () => void;
}

const DATE_SHORTCUTS = [
  {
    label: "Hoy",
    getValue: () => {
      const d = new Date(); d.setHours(9, 0, 0, 0); return d;
    },
  },
  {
    label: "Mañana",
    getValue: () => {
      const d = new Date(); d.setDate(d.getDate() + 1); d.setHours(9, 0, 0, 0); return d;
    },
  },
  {
    label: "Próxima semana",
    getValue: () => {
      const d = new Date();
      const day = d.getDay();
      d.setDate(d.getDate() + (day === 0 ? 1 : 8 - day));
      d.setHours(9, 0, 0, 0);
      return d;
    },
  },
];

export function TaskContextMenu({
  task, projects, children,
  onEdit, onDelete, onDuplicate,
  onSetDate, onSetPriority, onMoveToProject,
  onAddAbove, onAddBelow,
}: TaskContextMenuProps) {

  const copyLink = () => {
    const url = `${window.location.origin}/task/${task.id}`;
    navigator.clipboard.writeText(url).catch(() => {});
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<span className="inline-flex" />}>
        {children}
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-52">
        {/* Añadir tarea encima/debajo */}
        <DropdownMenuItem onClick={onAddAbove}>
          <Plus className="mr-2 h-4 w-4" />
          Añadir tarea encima
        </DropdownMenuItem>
        <DropdownMenuItem onClick={onAddBelow}>
          <Plus className="mr-2 h-4 w-4" />
          Añadir tarea debajo
        </DropdownMenuItem>

        <DropdownMenuSeparator />

        {/* Editar */}
        <DropdownMenuItem onClick={onEdit}>
          <Pencil className="mr-2 h-4 w-4" />
          Editar
        </DropdownMenuItem>

        {/* Fecha */}
        <DropdownMenuSub>
          <DropdownMenuSubTrigger>
            <Calendar className="mr-2 h-4 w-4" />
            Fecha
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent className="w-44">
            {DATE_SHORTCUTS.map((s) => (
              <DropdownMenuItem key={s.label} onClick={() => onSetDate(s.getValue())}>
                {s.label}
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => onSetDate(null)}>
              <CalendarX className="mr-2 h-4 w-4" />
              Sin fecha
            </DropdownMenuItem>
          </DropdownMenuSubContent>
        </DropdownMenuSub>

        {/* Prioridad */}
        <DropdownMenuSub>
          <DropdownMenuSubTrigger>
            <Flag className="mr-2 h-4 w-4" />
            Prioridad
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent className="w-40">
            {(["P1", "P2", "P3", "P4"] as Priority[]).map((p) => (
              <DropdownMenuItem
                key={p}
                onClick={() => onSetPriority(p)}
                className={task.priority === p ? "bg-accent" : ""}
              >
                <Flag
                  className="mr-2 h-4 w-4"
                  style={{ color: PRIORITY_CONFIG[p].color }}
                />
                {PRIORITY_CONFIG[p].label}
              </DropdownMenuItem>
            ))}
          </DropdownMenuSubContent>
        </DropdownMenuSub>

        {/* Mover a proyecto */}
        <DropdownMenuSub>
          <DropdownMenuSubTrigger>
            <FolderOpen className="mr-2 h-4 w-4" />
            Mover a proyecto
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent className="w-48 max-h-60 overflow-y-auto">
            <DropdownMenuItem onClick={() => onMoveToProject(null)}>
              <span className="mr-2">#</span>
              Bandeja de entrada
            </DropdownMenuItem>
            {projects.map((p) => (
              <DropdownMenuItem
                key={p.id}
                onClick={() => onMoveToProject(p.id)}
                className={task.projectId === p.id ? "bg-accent" : ""}
              >
                <span
                  className="mr-2 text-xs font-bold"
                  style={{ color: p.color }}
                >
                  #
                </span>
                {p.name}
              </DropdownMenuItem>
            ))}
          </DropdownMenuSubContent>
        </DropdownMenuSub>

        <DropdownMenuSeparator />

        {/* Duplicar */}
        <DropdownMenuItem onClick={onDuplicate}>
          <Copy className="mr-2 h-4 w-4" />
          Duplicar
        </DropdownMenuItem>

        {/* Copiar enlace */}
        <DropdownMenuItem onClick={copyLink}>
          <Link className="mr-2 h-4 w-4" />
          Copiar enlace
        </DropdownMenuItem>

        <DropdownMenuSeparator />

        {/* Eliminar */}
        <DropdownMenuItem
          onClick={onDelete}
          className="text-destructive focus:text-destructive"
        >
          <Trash2 className="mr-2 h-4 w-4" />
          Eliminar
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
