"use client";

import React, { useState, useRef, useCallback, useEffect } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  Bold,
  Italic,
  Code,
  Heading2,
  List,
  ListOrdered,
  Quote,
  Minus,
  Eye,
  Edit3,
  Columns2,
  Trash2,
  Hash,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { TagBadge } from "@/components/common/TagBadge";
import type { NoteWithRelations, Tag } from "@/types";
import type { ProjectWithChildren } from "@/types";
import { toast } from "sonner";

type ViewMode = "edit" | "split" | "preview";

interface NoteEditorProps {
  note: NoteWithRelations;
  projects: ProjectWithChildren[];
  tags: Tag[];
  onSave: (id: string, data: { title?: string; content?: string; projectId?: string | null; tagIds?: string[] }) => void;
  onDelete: (id: string) => void;
}

function insertMarkdown(
  textarea: HTMLTextAreaElement,
  prefix: string,
  suffix = "",
  placeholder = "texto"
): string {
  const start = textarea.selectionStart;
  const end = textarea.selectionEnd;
  const selected = textarea.value.slice(start, end) || placeholder;
  const before = textarea.value.slice(0, start);
  const after = textarea.value.slice(end);
  const newValue = `${before}${prefix}${selected}${suffix}${after}`;
  const newCursorStart = start + prefix.length;
  const newCursorEnd = newCursorStart + selected.length;
  return [newValue, newCursorStart, newCursorEnd] as unknown as string;
}

export function NoteEditor({ note, projects, tags, onSave, onDelete }: NoteEditorProps) {
  const [title, setTitle] = useState(note.title);
  const [content, setContent] = useState(note.content);
  const [viewMode, setViewMode] = useState<ViewMode>("edit");
  const [isSaving, setIsSaving] = useState(false);
  const [showProjectMenu, setShowProjectMenu] = useState(false);
  const [showTagMenu, setShowTagMenu] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Sincronizar cuando cambia la nota seleccionada
  useEffect(() => {
    setTitle(note.title);
    setContent(note.content);
  }, [note.id, note.title, note.content]);

  const triggerSave = useCallback(
    (updates: { title?: string; content?: string }) => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
      setIsSaving(true);
      saveTimer.current = setTimeout(async () => {
        onSave(note.id, updates);
        setIsSaving(false);
      }, 800);
    },
    [note.id, onSave]
  );

  const handleTitleChange = (val: string) => {
    setTitle(val);
    triggerSave({ title: val, content });
  };

  const handleContentChange = (val: string) => {
    setContent(val);
    triggerSave({ title, content: val });
  };

  const applyFormat = (prefix: string, suffix = "", placeholder = "texto") => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    const result = insertMarkdown(textarea, prefix, suffix, placeholder) as unknown as [string, number, number];
    const [newValue, cursorStart, cursorEnd] = result;
    handleContentChange(newValue);
    requestAnimationFrame(() => {
      textarea.focus();
      textarea.setSelectionRange(cursorStart, cursorEnd);
    });
  };

  const applyLinePrefix = (prefix: string) => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    const start = textarea.selectionStart;
    const lineStart = textarea.value.lastIndexOf("\n", start - 1) + 1;
    const newValue =
      textarea.value.slice(0, lineStart) + prefix + textarea.value.slice(lineStart);
    handleContentChange(newValue);
    requestAnimationFrame(() => {
      textarea.focus();
      textarea.setSelectionRange(start + prefix.length, start + prefix.length);
    });
  };

  const handleDelete = () => {
    if (confirm(`¿Eliminar la nota "${note.title}"?`)) {
      onDelete(note.id);
    }
  };

  const handleProjectChange = (projectId: string | null) => {
    onSave(note.id, { projectId });
    setShowProjectMenu(false);
  };

  const handleTagToggle = (tagId: string) => {
    const currentTagIds = note.tags?.map((t) => t.id) ?? [];
    const newTagIds = currentTagIds.includes(tagId)
      ? currentTagIds.filter((id) => id !== tagId)
      : [...currentTagIds, tagId];
    onSave(note.id, { tagIds: newTagIds });
  };

  type ToolbarItem =
    | { separator: true }
    | { icon: React.ElementType; label: string; action: () => void };

  const toolbar: ToolbarItem[] = [
    { icon: Bold, label: "Negrita", action: () => applyFormat("**", "**", "negrita") },
    { icon: Italic, label: "Cursiva", action: () => applyFormat("*", "*", "cursiva") },
    { icon: Code, label: "Código", action: () => applyFormat("`", "`", "código") },
    { separator: true },
    { icon: Heading2, label: "Encabezado", action: () => applyLinePrefix("## ") },
    { icon: List, label: "Lista", action: () => applyLinePrefix("- ") },
    { icon: ListOrdered, label: "Lista numerada", action: () => applyLinePrefix("1. ") },
    { icon: Quote, label: "Cita", action: () => applyLinePrefix("> ") },
    { icon: Minus, label: "Separador", action: () => handleContentChange(content + "\n\n---\n\n") },
  ];

  return (
    <div className="flex h-full flex-col">
      {/* Header del editor */}
      <div className="flex items-center justify-between border-b border-border px-6 py-3">
        <input
          type="text"
          value={title}
          onChange={(e) => handleTitleChange(e.target.value)}
          placeholder="Título de la nota"
          className="flex-1 bg-transparent text-lg font-semibold placeholder:text-muted-foreground/50 focus:outline-none"
        />
        <div className="flex items-center gap-1">
          {isSaving && (
            <span className="mr-2 text-xs text-muted-foreground">Guardando…</span>
          )}
          {/* Modos de vista */}
          {(["edit", "split", "preview"] as ViewMode[]).map((mode) => {
            const icons = { edit: Edit3, split: Columns2, preview: Eye };
            const labels = { edit: "Editar", split: "Dividir", preview: "Vista previa" };
            const Icon = icons[mode];
            return (
              <button
                key={mode}
                onClick={() => setViewMode(mode)}
                title={labels[mode]}
                className={cn(
                  "flex h-7 w-7 items-center justify-center rounded-md transition-colors",
                  viewMode === mode
                    ? "bg-accent text-accent-foreground"
                    : "text-muted-foreground hover:bg-accent/50"
                )}
              >
                <Icon className="h-3.5 w-3.5" />
              </button>
            );
          })}
          <div className="mx-1 h-4 w-px bg-border" />
          <button
            onClick={handleDelete}
            title="Eliminar nota"
            className="flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Barra de herramientas Markdown */}
      {(viewMode === "edit" || viewMode === "split") && (
        <div className="flex items-center gap-0.5 border-b border-border px-4 py-1.5">
          {toolbar.map((item, i) => {
            if ("separator" in item) {
              return <div key={i} className="mx-1 h-4 w-px bg-border" />;
            }
            const Icon = item.icon;
            return (
              <button
                key={i}
                onClick={item.action}
                title={item.label}
                className="flex h-7 w-7 items-center justify-center rounded text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
              >
                <Icon className="h-3.5 w-3.5" />
              </button>
            );
          })}
        </div>
      )}

      {/* Área de edición / preview */}
      <div className="flex flex-1 overflow-hidden">
        {/* Editor */}
        {(viewMode === "edit" || viewMode === "split") && (
          <div className={cn("flex flex-col", viewMode === "split" ? "w-1/2 border-r border-border" : "w-full")}>
            <textarea
              ref={textareaRef}
              value={content}
              onChange={(e) => handleContentChange(e.target.value)}
              placeholder="Escribe en Markdown…

# Encabezado
**negrita**, *cursiva*, `código`

- elemento de lista
- otro elemento"
              className="h-full flex-1 resize-none bg-transparent p-6 font-mono text-sm leading-relaxed placeholder:text-muted-foreground/40 focus:outline-none"
              spellCheck={false}
            />
          </div>
        )}

        {/* Preview */}
        {(viewMode === "preview" || viewMode === "split") && (
          <div
            className={cn(
              "flex-1 overflow-y-auto p-6",
              viewMode === "split" && "w-1/2"
            )}
          >
            {content ? (
              <div className="prose prose-sm dark:prose-invert max-w-none">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                  {content}
                </ReactMarkdown>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground/40">Sin contenido</p>
            )}
          </div>
        )}
      </div>

      {/* Barra inferior: proyecto + etiquetas */}
      <div className="flex flex-wrap items-center gap-2 border-t border-border px-6 py-2">
        {/* Proyecto */}
        <div className="relative">
          <button
            onClick={() => { setShowProjectMenu(!showProjectMenu); setShowTagMenu(false); }}
            className="flex items-center gap-1.5 rounded-md px-2 py-1 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
          >
            <Hash className="h-3 w-3" />
            {note.project ? (
              <span className="flex items-center gap-1">
                <span
                  className="inline-block h-2 w-2 rounded-full"
                  style={{ backgroundColor: note.project.color }}
                />
                {note.project.name}
              </span>
            ) : (
              "Sin proyecto"
            )}
          </button>
          {showProjectMenu && (
            <div className="absolute bottom-full left-0 mb-1 z-50 min-w-[160px] rounded-lg border border-border bg-popover p-1 shadow-md">
              <button
                onClick={() => handleProjectChange(null)}
                className="w-full rounded px-3 py-1.5 text-left text-xs hover:bg-accent"
              >
                Sin proyecto
              </button>
              {projects.map((p) => (
                <button
                  key={p.id}
                  onClick={() => handleProjectChange(p.id)}
                  className="flex w-full items-center gap-2 rounded px-3 py-1.5 text-left text-xs hover:bg-accent"
                >
                  <span
                    className="inline-block h-2 w-2 rounded-full"
                    style={{ backgroundColor: p.color }}
                  />
                  {p.name}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Etiquetas activas */}
        {note.tags?.map((tag) => (
          <button
            key={tag.id}
            onClick={() => handleTagToggle(tag.id)}
            title="Quitar etiqueta"
            className="transition-opacity hover:opacity-60"
          >
            <TagBadge tag={tag} />
          </button>
        ))}

        {/* Añadir etiqueta */}
        {tags.length > 0 && (
          <div className="relative">
            <button
              onClick={() => { setShowTagMenu(!showTagMenu); setShowProjectMenu(false); }}
              className="rounded-md px-2 py-1 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
            >
              + Etiqueta
            </button>
            {showTagMenu && (
              <div className="absolute bottom-full left-0 mb-1 z-50 min-w-[160px] rounded-lg border border-border bg-popover p-1 shadow-md">
                {tags.map((tag) => {
                  const active = note.tags?.some((t) => t.id === tag.id);
                  return (
                    <button
                      key={tag.id}
                      onClick={() => handleTagToggle(tag.id)}
                      className={cn(
                        "flex w-full items-center gap-2 rounded px-3 py-1.5 text-left text-xs hover:bg-accent",
                        active && "font-medium"
                      )}
                    >
                      <span
                        className="inline-block h-2 w-2 rounded-full"
                        style={{ backgroundColor: tag.color }}
                      />
                      {tag.name}
                      {active && <span className="ml-auto text-primary">✓</span>}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
