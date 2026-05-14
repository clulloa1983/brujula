"use client";

import { useState } from "react";
import { Filter as FilterIcon, Check } from "lucide-react";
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
import { PRIORITY_CONFIG, PROJECT_COLORS } from "@/types";
import type { FilterQuery } from "@/hooks/useFilters";
import type { Tag, ProjectWithChildren } from "@/types";

const STATUS_OPTIONS = [
  { value: "TODO", label: "Por hacer" },
  { value: "IN_PROGRESS", label: "En progreso" },
  { value: "DONE", label: "Completada" },
];

const FILTER_COLORS = PROJECT_COLORS.slice(0, 8).map((c) => c.value);

interface FilterFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tags: Tag[];
  projects: ProjectWithChildren[];
  initialData?: {
    id: string;
    name: string;
    color: string | null;
    query: FilterQuery;
  };
  onSubmit: (data: { name: string; color: string | null; query: FilterQuery }) => Promise<void>;
  onDelete?: () => Promise<void>;
}

interface ToggleChipProps {
  label: string;
  active: boolean;
  color?: string;
  onClick: () => void;
}

function ToggleChip({ label, active, color, onClick }: ToggleChipProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-all ${
        active
          ? "border-primary/30 bg-primary/10 text-foreground"
          : "border-border text-muted-foreground hover:border-primary/20 hover:bg-muted/40"
      }`}
    >
      {color && (
        <span
          className="h-2 w-2 rounded-full shrink-0"
          style={{ backgroundColor: color }}
        />
      )}
      {label}
      {active && <Check className="h-3 w-3 ml-0.5" />}
    </button>
  );
}

export function FilterFormDialog({
  open,
  onOpenChange,
  tags,
  projects,
  initialData,
  onSubmit,
  onDelete,
}: FilterFormDialogProps) {
  const isEdit = !!initialData;

  const [name, setName] = useState(initialData?.name ?? "");
  const [color, setColor] = useState(initialData?.color ?? FILTER_COLORS[0]);
  const [selectedPriorities, setSelectedPriorities] = useState<string[]>(
    initialData?.query.priority ?? []
  );
  const [selectedTags, setSelectedTags] = useState<string[]>(
    initialData?.query.tags ?? []
  );
  const [selectedProject, setSelectedProject] = useState<string>(
    initialData?.query.project ?? ""
  );
  const [selectedStatuses, setSelectedStatuses] = useState<string[]>(
    initialData?.query.status ?? []
  );
  const [searchText, setSearchText] = useState(initialData?.query.search ?? "");
  const [submitting, setSubmitting] = useState(false);

  const toggleInArray = (arr: string[], value: string) =>
    arr.includes(value) ? arr.filter((v) => v !== value) : [...arr, value];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    setSubmitting(true);
    try {
      const query: FilterQuery = {};
      if (selectedPriorities.length > 0) query.priority = selectedPriorities;
      if (selectedTags.length > 0) query.tags = selectedTags;
      if (selectedProject) query.project = selectedProject;
      if (selectedStatuses.length > 0) query.status = selectedStatuses;
      if (searchText.trim()) query.search = searchText.trim();

      await onSubmit({ name: name.trim(), color, query });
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

  // Aplanar proyectos con hijos para el selector
  const allProjects = projects.flatMap((p) => [
    p,
    ...(p.children ?? []).map((c) => ({ ...c, name: `  └ ${c.name}` })),
  ]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FilterIcon className="h-4 w-4" />
            {isEdit ? "Editar filtro" : "Nuevo filtro"}
          </DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Modifica las condiciones del filtro"
              : "Define las condiciones para filtrar tareas"}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Nombre y color */}
          <div className="flex items-end gap-3">
            <div className="flex-1 space-y-1.5">
              <Label htmlFor="filter-name">Nombre</Label>
              <Input
                id="filter-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nombre del filtro"
                autoFocus
              />
            </div>
            <div className="space-y-1.5">
              <Label>Color</Label>
              <div className="flex gap-1.5">
                {FILTER_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setColor(c)}
                    className="h-6 w-6 rounded-full transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2"
                    style={{
                      backgroundColor: c,
                      outline: color === c ? `2px solid ${c}` : "none",
                      outlineOffset: "2px",
                    }}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Prioridad */}
          <div className="space-y-1.5">
            <Label>Prioridad</Label>
            <div className="flex flex-wrap gap-1.5">
              {(Object.entries(PRIORITY_CONFIG) as [string, { label: string; color: string }][]).map(
                ([key, { label, color: pColor }]) => (
                  <ToggleChip
                    key={key}
                    label={`${key} — ${label}`}
                    color={pColor}
                    active={selectedPriorities.includes(key)}
                    onClick={() => setSelectedPriorities(toggleInArray(selectedPriorities, key))}
                  />
                )
              )}
            </div>
          </div>

          {/* Etiquetas */}
          {tags.length > 0 && (
            <div className="space-y-1.5">
              <Label>Etiquetas</Label>
              <div className="flex flex-wrap gap-1.5">
                {tags.map((tag) => (
                  <ToggleChip
                    key={tag.id}
                    label={tag.name}
                    color={tag.color}
                    active={selectedTags.includes(tag.id)}
                    onClick={() => setSelectedTags(toggleInArray(selectedTags, tag.id))}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Proyecto */}
          <div className="space-y-1.5">
            <Label htmlFor="filter-project">Proyecto</Label>
            <select
              id="filter-project"
              value={selectedProject}
              onChange={(e) => setSelectedProject(e.target.value)}
              className="flex h-9 w-full rounded-md border border-border bg-background px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary"
            >
              <option value="">Todos los proyectos</option>
              <option value="inbox">Bandeja de entrada</option>
              {allProjects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          {/* Estado */}
          <div className="space-y-1.5">
            <Label>Estado</Label>
            <div className="flex flex-wrap gap-1.5">
              {STATUS_OPTIONS.map(({ value, label }) => (
                <ToggleChip
                  key={value}
                  label={label}
                  active={selectedStatuses.includes(value)}
                  onClick={() => setSelectedStatuses(toggleInArray(selectedStatuses, value))}
                />
              ))}
            </div>
          </div>

          {/* Búsqueda por texto */}
          <div className="space-y-1.5">
            <Label htmlFor="filter-search">Contiene texto</Label>
            <Input
              id="filter-search"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Buscar en títulos…"
            />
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
            <Button type="submit" size="sm" disabled={submitting || !name.trim()}>
              {isEdit ? "Guardar" : "Crear filtro"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
