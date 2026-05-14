"use client";

import { useState, useCallback } from "react";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { CalendarIcon, Flag, Tag, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { DateHighlighter } from "./DateHighlighter";
import { useDateParser } from "@/hooks/useDateParser";
import { useTags } from "@/hooks/useTags";
import { TagBadge } from "@/components/common/TagBadge";
import { PRIORITY_CONFIG } from "@/types";
import type { Priority, Tag as TagType } from "@/types";

interface TaskFormSubmitData {
  title: string;
  description?: string;
  priority: Priority;
  scheduledAt?: Date | null;
  projectId?: string | null;
  sectionId?: string | null;
  tagIds?: string[];
}

interface TaskFormProps {
  projectId?: string | null;
  sectionId?: string | null;
  defaultTitle?: string;
  defaultDescription?: string;
  defaultPriority?: Priority;
  defaultDate?: Date | null;
  defaultTagIds?: string[];
  submitLabel?: string;
  onSubmit: (data: TaskFormSubmitData) => Promise<void>;
  onCancel: () => void;
}

const PRIORITY_OPTIONS: { value: Priority; label: string }[] = [
  { value: "P1", label: "Urgente" },
  { value: "P2", label: "Alta" },
  { value: "P3", label: "Media" },
  { value: "P4", label: "Sin prioridad" },
];

const DATE_SHORTCUTS = [
  { label: "Hoy",          getValue: () => { const d = new Date(); d.setHours(9,0,0,0); return d; } },
  { label: "Mañana",       getValue: () => { const d = new Date(); d.setDate(d.getDate()+1); d.setHours(9,0,0,0); return d; } },
  { label: "Próxima semana", getValue: () => { const d = new Date(); const day = d.getDay(); d.setDate(d.getDate()+(day===0?1:8-day)); d.setHours(9,0,0,0); return d; } },
];

export function TaskForm({
  projectId, sectionId,
  defaultTitle = "", defaultDescription = "",
  defaultPriority = "P4", defaultDate = null, defaultTagIds = [],
  submitLabel = "Añadir tarea",
  onSubmit, onCancel,
}: TaskFormProps) {
  const [title, setTitle] = useState(defaultTitle);
  const [description, setDescription] = useState(defaultDescription);
  const [showDescription, setShowDescription] = useState(!!defaultDescription);
  const [priority, setPriority] = useState<Priority>(defaultPriority);
  const [scheduledAt, setScheduledAt] = useState<Date | null>(defaultDate);
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>(defaultTagIds);
  const [datePickerOpen, setDatePickerOpen] = useState(false);
  const [priorityOpen, setPriorityOpen] = useState(false);
  const [tagsOpen, setTagsOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { result: dateResult, parse: parseDate, clear: clearDateParse } = useDateParser();
  const { tags: allTags } = useTags();

  const handleTitleChange = useCallback((value: string) => {
    setTitle(value);
    parseDate(value);
  }, [parseDate]);

  const effectiveDate = scheduledAt ?? dateResult?.date ?? null;

  const resetDate = () => { setScheduledAt(null); clearDateParse(); };

  const toggleTag = (tagId: string) => {
    setSelectedTagIds((prev) =>
      prev.includes(tagId) ? prev.filter((id) => id !== tagId) : [...prev, tagId]
    );
  };

  const selectedTags = allTags.filter((t) => selectedTagIds.includes(t.id));

  const handleSubmit = async () => {
    if (!title.trim() || isSubmitting) return;
    setIsSubmitting(true);

    let cleanTitle = title;
    if (dateResult && !scheduledAt) {
      cleanTitle = (title.slice(0, dateResult.index) + title.slice(dateResult.end))
        .replace(/\s+/g, " ").trim();
    }

    try {
      await onSubmit({
        title: cleanTitle,
        description: description.trim() || undefined,
        priority,
        scheduledAt: effectiveDate,
        projectId: projectId ?? null,
        sectionId: sectionId ?? null,
        tagIds: selectedTagIds,
      });
      setTitle("");
      setDescription("");
      setPriority("P4");
      setScheduledAt(null);
      setSelectedTagIds([]);
      setShowDescription(false);
      clearDateParse();
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSubmit(); }
    if (e.key === "Escape") onCancel();
  };

  const priorityCfg = PRIORITY_CONFIG[priority];

  return (
    <div className="rounded-lg border border-border bg-card shadow-sm">
      {/* Título */}
      <div className="px-3 pt-3">
        <DateHighlighter
          value={title}
          onChange={handleTitleChange}
          parseResult={dateResult}
          placeholder="Nombre de la tarea"
          autoFocus
          onKeyDown={handleKeyDown}
          className="font-medium"
        />
      </div>

      {/* Descripción */}
      <div className="px-3 pb-1 pt-1">
        {showDescription ? (
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Descripción"
            rows={2}
            className="w-full resize-none bg-transparent text-sm text-muted-foreground outline-none placeholder:text-muted-foreground/60"
            onKeyDown={(e) => { if (e.key === "Escape") onCancel(); }}
          />
        ) : (
          <button
            type="button"
            className="text-xs text-muted-foreground/60 hover:text-muted-foreground"
            onClick={() => setShowDescription(true)}
          >
            Añadir descripción
          </button>
        )}
      </div>

      {/* Barra de acciones */}
      <div className="flex flex-wrap items-center gap-1 border-t border-border px-2 py-1.5">
        {/* Fecha */}
        <Popover open={datePickerOpen} onOpenChange={setDatePickerOpen}>
          <PopoverTrigger render={<span className="inline-flex" />}>
            <Button
              variant="ghost" size="sm"
              className={cn(
                "h-7 gap-1.5 rounded-full px-2.5 text-xs",
                effectiveDate
                  ? "border border-blue-300 bg-blue-50 text-blue-700 dark:border-blue-700 dark:bg-blue-950 dark:text-blue-300"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <CalendarIcon className="h-3.5 w-3.5" />
              {effectiveDate ? format(effectiveDate, "d MMM", { locale: es }) : "Fecha"}
              {effectiveDate && (
                <span className="ml-0.5 hover:text-red-500"
                  onClick={(e) => { e.stopPropagation(); resetDate(); }}>
                  <X className="h-3 w-3" />
                </span>
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <div className="flex gap-1 border-b border-border p-2">
              {DATE_SHORTCUTS.map((s) => (
                <Button key={s.label} variant="ghost" size="sm"
                  className="h-7 rounded-full px-2.5 text-xs"
                  onClick={() => { setScheduledAt(s.getValue()); setDatePickerOpen(false); }}>
                  {s.label}
                </Button>
              ))}
            </div>
            <Calendar mode="single" selected={effectiveDate ?? undefined}
              onSelect={(d) => { setScheduledAt(d ?? null); setDatePickerOpen(false); }}
              locale={es} initialFocus />
          </PopoverContent>
        </Popover>

        {/* Prioridad */}
        <Popover open={priorityOpen} onOpenChange={setPriorityOpen}>
          <PopoverTrigger render={<span className="inline-flex" />}>
            <Button
              variant="ghost" size="sm"
              className={cn(
                "h-7 gap-1.5 rounded-full px-2.5 text-xs",
                priority !== "P4" ? "border" : "text-muted-foreground hover:text-foreground"
              )}
              style={priority !== "P4" ? { borderColor: priorityCfg.color, color: priorityCfg.color } : undefined}
            >
              <Flag className="h-3.5 w-3.5" />
              {priority !== "P4" ? priorityCfg.label : "Prioridad"}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-44 p-1" align="start">
            {PRIORITY_OPTIONS.map((opt) => (
              <button key={opt.value}
                className={cn("flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-sm transition-colors hover:bg-accent", priority === opt.value && "bg-accent")}
                onClick={() => { setPriority(opt.value); setPriorityOpen(false); }}>
                <Flag className="h-4 w-4" style={{ color: PRIORITY_CONFIG[opt.value].color }} />
                {opt.label}
              </button>
            ))}
          </PopoverContent>
        </Popover>

        {/* Etiquetas */}
        {allTags.length > 0 && (
          <Popover open={tagsOpen} onOpenChange={setTagsOpen}>
            <PopoverTrigger render={<span className="inline-flex" />}>
              <Button
                variant="ghost" size="sm"
                className={cn(
                  "h-7 gap-1.5 rounded-full px-2.5 text-xs",
                  selectedTagIds.length > 0 ? "border border-border" : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Tag className="h-3.5 w-3.5" />
                {selectedTagIds.length > 0 ? `${selectedTagIds.length} etiqueta${selectedTagIds.length > 1 ? "s" : ""}` : "Etiquetas"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-52 p-1" align="start">
              {allTags.map((tag) => (
                <button key={tag.id}
                  className={cn("flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-sm transition-colors hover:bg-accent", selectedTagIds.includes(tag.id) && "bg-accent")}
                  onClick={() => toggleTag(tag.id)}>
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: tag.color }} />
                  {tag.name}
                  {selectedTagIds.includes(tag.id) && <span className="ml-auto text-xs">✓</span>}
                </button>
              ))}
            </PopoverContent>
          </Popover>
        )}

        {/* Pills de etiquetas seleccionadas */}
        {selectedTags.map((tag) => (
          <TagBadge key={tag.id} tag={tag} onRemove={() => toggleTag(tag.id)} />
        ))}
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between border-t border-border px-3 py-2">
        <span className="text-xs text-muted-foreground">
          {projectId ? `#${projectId.slice(0, 8)}` : "#Inbox"}
        </span>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={onCancel} className="h-7 text-xs">
            Cancelar
          </Button>
          <Button size="sm" className="h-7 text-xs"
            onClick={handleSubmit} disabled={!title.trim() || isSubmitting}>
            {submitLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
