"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from "@/components/ui/command";
import {
  Inbox,
  CalendarCheck,
  CalendarDays,
  Calendar,
  FileText,
  Tag,
  BarChart2,
  Settings,
  Plus,
  Hash,
  CheckCircle2,
  Circle,
} from "lucide-react";
import { useUiStore } from "@/store/uiStore";
import { useOpenTaskForm } from "@/hooks/useOpenTaskForm";
import { useProjectStore } from "@/store/projectStore";

interface SearchTask {
  id: string;
  title: string;
  status: string;
  priority: string;
  projectId: string | null;
  project: { name: string; color: string } | null;
}

interface SearchNote {
  id: string;
  title: string;
  projectId: string | null;
  project: { name: string; color: string } | null;
}

const navItems: { href: string; label: string; icon: React.ElementType; shortcut?: string }[] = [
  { href: "/inbox", label: "Bandeja de entrada", icon: Inbox, shortcut: "1" },
  { href: "/today", label: "Hoy", icon: CalendarCheck, shortcut: "2" },
  { href: "/upcoming", label: "Próximo", icon: CalendarDays, shortcut: "3" },
  { href: "/filters", label: "Filtros y Etiquetas", icon: Tag },
  { href: "/calendar", label: "Calendario", icon: Calendar },
  { href: "/notes", label: "Notas", icon: FileText },
  { href: "/reports", label: "Reportes", icon: BarChart2 },
  { href: "/settings", label: "Configuración", icon: Settings },
];

export function CommandPalette() {
  const router = useRouter();
  const { commandPaletteOpen, setCommandPaletteOpen } = useUiStore();
  const openTaskForm = useOpenTaskForm();
  const { projects } = useProjectStore();
  const [query, setQuery] = useState("");
  const [searchTasks, setSearchTasks] = useState<SearchTask[]>([]);
  const [searchNotes, setSearchNotes] = useState<SearchNote[]>([]);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>();

  const close = () => {
    setCommandPaletteOpen(false);
    setQuery("");
    setSearchTasks([]);
    setSearchNotes([]);
  };

  const navigate = (href: string) => {
    router.push(href);
    close();
  };

  useEffect(() => {
    if (!commandPaletteOpen) return;
    setQuery("");
    setSearchTasks([]);
    setSearchNotes([]);
  }, [commandPaletteOpen]);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (query.trim().length < 2) {
      setSearchTasks([]);
      setSearchNotes([]);
      return;
    }
    debounceRef.current = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query.trim())}`);
        if (!res.ok) return;
        const data = await res.json();
        setSearchTasks(data.tasks ?? []);
        setSearchNotes(data.notes ?? []);
      } catch { /* ignore */ }
    }, 250);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [query]);

  const hasSearchResults = searchTasks.length > 0 || searchNotes.length > 0;
  const isSearching = query.trim().length >= 2;

  return (
    <CommandDialog open={commandPaletteOpen} onOpenChange={setCommandPaletteOpen}>
      <CommandInput
        placeholder="Buscar tareas, notas o ir a..."
        value={query}
        onValueChange={setQuery}
      />
      <CommandList>
        <CommandEmpty>
          {isSearching ? "Sin resultados para esta búsqueda." : "Sin resultados."}
        </CommandEmpty>

        {/* Resultados de búsqueda */}
        {searchTasks.length > 0 && (
          <CommandGroup heading="Tareas">
            {searchTasks.map((task) => (
              <CommandItem
                key={task.id}
                value={`task-${task.id}-${task.title}`}
                onSelect={() => {
                  if (task.projectId) {
                    navigate(`/project/${task.projectId}`);
                  } else {
                    navigate("/inbox");
                  }
                }}
              >
                {task.status === "DONE" ? (
                  <CheckCircle2 className="mr-2 h-4 w-4 text-muted-foreground" />
                ) : (
                  <Circle className="mr-2 h-4 w-4 text-muted-foreground" />
                )}
                <span className={task.status === "DONE" ? "line-through text-muted-foreground" : ""}>
                  {task.title}
                </span>
                {task.project && (
                  <span className="ml-auto text-xs text-muted-foreground">
                    {task.project.name}
                  </span>
                )}
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {searchNotes.length > 0 && (
          <>
            {searchTasks.length > 0 && <CommandSeparator />}
            <CommandGroup heading="Notas">
              {searchNotes.map((note) => (
                <CommandItem
                  key={note.id}
                  value={`note-${note.id}-${note.title}`}
                  onSelect={() => navigate("/notes")}
                >
                  <FileText className="mr-2 h-4 w-4 text-muted-foreground" />
                  <span>{note.title}</span>
                  {note.project && (
                    <span className="ml-auto text-xs text-muted-foreground">
                      {note.project.name}
                    </span>
                  )}
                </CommandItem>
              ))}
            </CommandGroup>
          </>
        )}

        {/* Navegación y acciones — siempre visibles */}
        {!isSearching && (
          <>
            <CommandGroup heading="Acciones">
              <CommandItem
                onSelect={() => {
                  close();
                  openTaskForm();
                }}
              >
                <Plus className="mr-2 h-4 w-4" />
                <span>Añadir tarea</span>
                <CommandShortcut>Q</CommandShortcut>
              </CommandItem>
            </CommandGroup>

            <CommandSeparator />

            <CommandGroup heading="Navegar">
              {navItems.map(({ href, label, icon: Icon, shortcut }) => (
                <CommandItem key={href} onSelect={() => navigate(href)}>
                  <Icon className="mr-2 h-4 w-4" />
                  <span>{label}</span>
                  {shortcut && <CommandShortcut>{shortcut}</CommandShortcut>}
                </CommandItem>
              ))}
            </CommandGroup>

            {projects.length > 0 && (
              <>
                <CommandSeparator />
                <CommandGroup heading="Proyectos">
                  {projects.map((project) => (
                    <CommandItem
                      key={project.id}
                      onSelect={() => navigate(`/project/${project.id}`)}
                    >
                      <Hash
                        className="mr-2 h-4 w-4"
                        style={{ color: project.color }}
                      />
                      <span>{project.name}</span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              </>
            )}
          </>
        )}

        {/* Mostrar acciones rápidas bajo resultados de búsqueda */}
        {isSearching && hasSearchResults && (
          <>
            <CommandSeparator />
            <CommandGroup heading="Acciones">
              <CommandItem
                onSelect={() => {
                  close();
                  openTaskForm();
                }}
              >
                <Plus className="mr-2 h-4 w-4" />
                <span>Añadir tarea</span>
              </CommandItem>
            </CommandGroup>
          </>
        )}
      </CommandList>
    </CommandDialog>
  );
}
