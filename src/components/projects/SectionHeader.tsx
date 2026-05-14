"use client";

import { useState, useRef, useEffect } from "react";
import { ChevronRight, MoreHorizontal, Pencil, Trash2, GripVertical } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { Section } from "@/types";

interface SectionHeaderProps {
  section: Section;
  taskCount: number;
  collapsed: boolean;
  onToggle: () => void;
  onRename: (name: string) => void;
  onDelete: () => void;
}

export function SectionHeader({
  section,
  taskCount,
  collapsed,
  onToggle,
  onRename,
  onDelete,
}: SectionHeaderProps) {
  const [editing, setEditing] = useState(false);
  const [nameValue, setNameValue] = useState(section.name);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editing) inputRef.current?.focus();
  }, [editing]);

  const commitRename = () => {
    const trimmed = nameValue.trim();
    if (trimmed && trimmed !== section.name) onRename(trimmed);
    else setNameValue(section.name);
    setEditing(false);
  };

  return (
    <div className="group flex items-center gap-1 py-1">
      <GripVertical className="h-4 w-4 shrink-0 text-transparent group-hover:text-muted-foreground/50 cursor-grab" />

      <button
        type="button"
        onClick={onToggle}
        className="flex items-center gap-1 text-muted-foreground hover:text-foreground transition-colors"
      >
        <ChevronRight
          className={cn("h-4 w-4 shrink-0 transition-transform duration-200", !collapsed && "rotate-90")}
        />
      </button>

      {editing ? (
        <input
          ref={inputRef}
          value={nameValue}
          onChange={(e) => setNameValue(e.target.value.slice(0, 120))}
          onBlur={commitRename}
          onKeyDown={(e) => {
            if (e.key === "Enter") commitRename();
            if (e.key === "Escape") { setNameValue(section.name); setEditing(false); }
          }}
          className="flex-1 bg-transparent text-sm font-semibold outline-none border-b border-border"
        />
      ) : (
        <button
          type="button"
          onDoubleClick={() => setEditing(true)}
          className="flex-1 text-left text-sm font-semibold text-foreground"
        >
          {section.name}
        </button>
      )}

      <span className="text-xs text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity">
        {taskCount}
      </span>

      <DropdownMenu>
        <DropdownMenuTrigger render={<span className="inline-flex" />}>
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground"
          >
            <MoreHorizontal className="h-3.5 w-3.5" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-44">
          <DropdownMenuItem onClick={() => setEditing(true)}>
            <Pencil className="mr-2 h-4 w-4" />
            Renombrar
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            className="text-destructive focus:text-destructive"
            onClick={onDelete}
          >
            <Trash2 className="mr-2 h-4 w-4" />
            Eliminar sección
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
