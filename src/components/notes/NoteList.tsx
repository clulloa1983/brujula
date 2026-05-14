"use client";

import { useState, useMemo } from "react";
import { formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";
import { Plus, Search, FileText, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { NoteWithRelations, Tag } from "@/types";
import type { ProjectWithChildren } from "@/types";

interface NoteListProps {
  notes: NoteWithRelations[];
  selectedNoteId: string | null;
  projects: ProjectWithChildren[];
  tags: Tag[];
  isLoading: boolean;
  onSelectNote: (id: string) => void;
  onCreateNote: () => void;
}

function getExcerpt(content: string): string {
  const plain = content.replace(/[#*`>_~\[\]]/g, "").trim();
  return plain.length > 80 ? plain.slice(0, 80) + "…" : plain || "Sin contenido";
}

export function NoteList({
  notes,
  selectedNoteId,
  projects,
  tags,
  isLoading,
  onSelectNote,
  onCreateNote,
}: NoteListProps) {
  const [search, setSearch] = useState("");
  const [filterProjectId, setFilterProjectId] = useState<string>("");
  const [filterTagId, setFilterTagId] = useState<string>("");

  const filtered = useMemo(() => {
    return notes.filter((note) => {
      if (filterProjectId) {
        if (filterProjectId === "none" && note.projectId !== null) return false;
        if (filterProjectId !== "none" && note.projectId !== filterProjectId) return false;
      }
      if (filterTagId && !note.tags?.some((t) => t.id === filterTagId)) return false;
      if (search) {
        const q = search.toLowerCase();
        return (
          note.title.toLowerCase().includes(q) ||
          note.content.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [notes, search, filterProjectId, filterTagId]);

  const hasFilters = search || filterProjectId || filterTagId;

  return (
    <div className="flex h-full flex-col border-r border-border">
      {/* Cabecera */}
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <span className="text-sm font-semibold">Notas</span>
        <button
          onClick={onCreateNote}
          className="flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
          title="Nueva nota"
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>

      {/* Búsqueda */}
      <div className="border-b border-border px-3 py-2">
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar notas…"
            className="w-full rounded-md bg-muted/50 py-1.5 pl-8 pr-7 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
          />
          {search && (
            <button
              onClick={() => setSearch("")}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Filtros */}
      {(projects.length > 0 || tags.length > 0) && (
        <div className="flex gap-1.5 border-b border-border px-3 py-2">
          {projects.length > 0 && (
            <select
              value={filterProjectId}
              onChange={(e) => setFilterProjectId(e.target.value)}
              className="flex-1 rounded-md border border-border bg-background px-2 py-1 text-xs text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
            >
              <option value="">Todos los proyectos</option>
              <option value="none">Sin proyecto</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          )}
          {tags.length > 0 && (
            <select
              value={filterTagId}
              onChange={(e) => setFilterTagId(e.target.value)}
              className="flex-1 rounded-md border border-border bg-background px-2 py-1 text-xs text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
            >
              <option value="">Todas las etiquetas</option>
              {tags.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          )}
        </div>
      )}

      {/* Lista */}
      <div className="flex-1 overflow-y-auto">
        {isLoading ? (
          <div className="space-y-2 p-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-16 animate-pulse rounded-lg bg-muted" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center gap-2 p-6 text-center">
            <FileText className="h-8 w-8 text-muted-foreground/40" />
            <p className="text-sm text-muted-foreground">
              {hasFilters ? "No hay notas que coincidan" : "Sin notas"}
            </p>
            {!hasFilters && (
              <button
                onClick={onCreateNote}
                className="text-xs text-primary hover:underline"
              >
                Crear una nota
              </button>
            )}
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {filtered.map((note) => (
              <li key={note.id}>
                <button
                  onClick={() => onSelectNote(note.id)}
                  className={cn(
                    "w-full px-4 py-3 text-left transition-colors hover:bg-accent/50",
                    selectedNoteId === note.id && "bg-accent"
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="line-clamp-1 text-sm font-medium">
                      {note.title || "Sin título"}
                    </span>
                    <span className="shrink-0 text-xs text-muted-foreground">
                      {formatDistanceToNow(new Date(note.updatedAt), {
                        addSuffix: true,
                        locale: es,
                      })}
                    </span>
                  </div>
                  <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
                    {getExcerpt(note.content)}
                  </p>
                  {note.tags && note.tags.length > 0 && (
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {note.tags.slice(0, 3).map((tag) => (
                        <span
                          key={tag.id}
                          className="rounded-full px-1.5 py-0.5 text-[10px] font-medium"
                          style={{
                            backgroundColor: tag.color + "25",
                            color: tag.color,
                          }}
                        >
                          {tag.name}
                        </span>
                      ))}
                      {note.tags.length > 3 && (
                        <span className="text-[10px] text-muted-foreground">
                          +{note.tags.length - 3}
                        </span>
                      )}
                    </div>
                  )}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
