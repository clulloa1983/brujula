"use client";

import { Suspense, useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import {
  Plus, Pencil, Trash2, Check, X, ListFilter, Tag as TagIcon,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EmptyState } from "@/components/common/EmptyState";
import { TagBadge } from "@/components/common/TagBadge";
import { FilterFormDialog } from "@/components/filters/FilterFormDialog";
import { FilterResultsView } from "@/components/filters/FilterResultsView";
import { useTags } from "@/hooks/useTags";
import { useFilters, type FilterQuery } from "@/hooks/useFilters";
import { useProjects } from "@/hooks/useProjects";
import { PROJECT_COLORS } from "@/types";
import type { Tag, Filter } from "@/types";

const TAG_COLORS = PROJECT_COLORS.map((c) => c.value);

/* ─── Helpers de tags ─── */
function ColorDot({ color, selected, onClick }: { color: string; selected?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="relative h-5 w-5 rounded-full transition-transform hover:scale-110"
      style={{ backgroundColor: color }}
      aria-label={color}
    >
      {selected && (
        <Check className="absolute inset-0 m-auto h-3 w-3 text-white drop-shadow" />
      )}
    </button>
  );
}

function TagRow({ tag, onSave, onDelete }: {
  tag: Tag;
  onSave: (id: string, name: string, color: string) => Promise<void>;
  onDelete: (id: string) => Promise<boolean | void>;
}) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(tag.name);
  const [color, setColor] = useState(tag.color);

  const handleSave = async () => {
    if (!name.trim()) return;
    await onSave(tag.id, name, color);
    setEditing(false);
  };

  if (editing) {
    return (
      <div className="flex items-center gap-3 rounded-lg border border-border bg-card p-3">
        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="h-8 flex-1"
          autoFocus
          onKeyDown={(e) => { if (e.key === "Enter") handleSave(); if (e.key === "Escape") setEditing(false); }}
        />
        <div className="flex flex-wrap gap-1.5">
          {TAG_COLORS.map((c) => (
            <ColorDot key={c} color={c} selected={color === c} onClick={() => setColor(c)} />
          ))}
        </div>
        <div className="flex gap-1">
          <Button size="icon" variant="ghost" className="h-7 w-7" onClick={handleSave}>
            <Check className="h-4 w-4" />
          </Button>
          <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => setEditing(false)}>
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="group flex items-center gap-3 rounded-lg border border-border bg-card px-3 py-2.5 transition-colors hover:bg-accent/30">
      <TagBadge tag={tag} size="md" />
      <div className="ml-auto flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
        <Button size="icon" variant="ghost" className="h-7 w-7 text-muted-foreground" onClick={() => setEditing(true)}>
          <Pencil className="h-3.5 w-3.5" />
        </Button>
        <Button size="icon" variant="ghost" className="h-7 w-7 text-muted-foreground hover:text-destructive" onClick={() => onDelete(tag.id)}>
          <Trash2 className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  );
}

/* ─── FilterCard ─── */
function FilterCard({ filter, active, onClick, onEdit, onDelete }: {
  filter: Filter;
  active: boolean;
  onClick: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const color = filter.color ?? "#808080";
  return (
    <div
      className={`group flex items-center gap-3 rounded-lg border bg-card px-3 py-2.5 cursor-pointer transition-colors ${
        active
          ? "border-primary/40 bg-primary/5"
          : "border-border hover:bg-accent/30"
      }`}
      onClick={onClick}
    >
      <span
        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-white"
        style={{ backgroundColor: color }}
      >
        <ListFilter className="h-3.5 w-3.5" />
      </span>
      <span className="flex-1 text-sm font-medium truncate">{filter.name}</span>
      <div className="flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
        <Button
          size="icon"
          variant="ghost"
          className="h-7 w-7 text-muted-foreground"
          onClick={(e) => { e.stopPropagation(); onEdit(); }}
        >
          <Pencil className="h-3.5 w-3.5" />
        </Button>
        <Button
          size="icon"
          variant="ghost"
          className="h-7 w-7 text-muted-foreground hover:text-destructive"
          onClick={(e) => { e.stopPropagation(); onDelete(); }}
        >
          <Trash2 className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  );
}

/* ─── Contenido principal (separado para Suspense) ─── */
function FiltersContent() {
  const searchParams = useSearchParams();

  const { tags, isLoading: tagsLoading, createTag, updateTag, deleteTag } = useTags();
  const { filters, isLoading: filtersLoading, createFilter, updateFilter, deleteFilter } = useFilters();
  const { projects } = useProjects({ autoFetch: true });

  // Estado de tags
  const [showTagForm, setShowTagForm] = useState(false);
  const [newTagName, setNewTagName] = useState("");
  const [newTagColor, setNewTagColor] = useState(TAG_COLORS[0]);

  // Estado de filtros
  const [filterFormOpen, setFilterFormOpen] = useState(false);
  const [editingFilter, setEditingFilter] = useState<Filter | null>(null);
  const [activeFilterId, setActiveFilterId] = useState<string | null>(null);

  // Abrir filtro desde query param (sidebar)
  useEffect(() => {
    const idFromUrl = searchParams.get("id");
    if (idFromUrl && filters.length > 0) {
      setActiveFilterId(idFromUrl);
    }
  }, [searchParams, filters]);

  const activeFilter = filters.find((f) => f.id === activeFilterId) ?? null;

  const handleCreateTag = async () => {
    if (!newTagName.trim()) return;
    await createTag(newTagName.trim(), newTagColor);
    setNewTagName("");
    setNewTagColor(TAG_COLORS[0]);
    setShowTagForm(false);
  };

  const handleSaveTag = async (id: string, name: string, color: string) => {
    await updateTag(id, { name, color });
  };

  const handleCreateFilter = async (data: {
    name: string;
    color: string | null;
    query: FilterQuery;
  }) => {
    const created = await createFilter(data);
    if (created) {
      toast.success("Filtro creado");
      setActiveFilterId(created.id);
    }
  };

  const handleUpdateFilter = async (data: {
    name: string;
    color: string | null;
    query: FilterQuery;
  }) => {
    if (!editingFilter) return;
    const updated = await updateFilter(editingFilter.id, data);
    if (updated) {
      toast.success("Filtro actualizado");
      setEditingFilter(null);
    }
  };

  const handleDeleteFilter = async () => {
    if (!editingFilter) return;
    await deleteFilter(editingFilter.id);
    toast.success("Filtro eliminado");
    if (activeFilterId === editingFilter.id) setActiveFilterId(null);
    setEditingFilter(null);
  };

  const handleDeleteFilterFromCard = async (id: string) => {
    await deleteFilter(id);
    toast.success("Filtro eliminado");
    if (activeFilterId === id) setActiveFilterId(null);
  };

  return (
    <>
      <div className="flex-1 overflow-auto px-6 py-4">
        <div className="mx-auto max-w-2xl space-y-8">

          {/* ─── SECCIÓN: Filtros guardados ─── */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <ListFilter className="h-4 w-4 text-muted-foreground" />
                <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                  Filtros guardados
                </h2>
              </div>
              <Button
                variant="ghost"
                size="sm"
                className="h-7 gap-1.5 text-xs"
                onClick={() => {
                  setEditingFilter(null);
                  setFilterFormOpen(true);
                }}
              >
                <Plus className="h-3.5 w-3.5" />
                Nuevo filtro
              </Button>
            </div>

            {filtersLoading ? (
              <div className="space-y-2">
                {[1, 2].map((i) => <div key={i} className="h-10 animate-pulse rounded-lg bg-muted" />)}
              </div>
            ) : filters.length === 0 ? (
              <EmptyState
                title="Sin filtros"
                description="Crea filtros para encontrar tareas por prioridad, etiqueta o proyecto."
                action={
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setEditingFilter(null);
                      setFilterFormOpen(true);
                    }}
                  >
                    <Plus className="mr-2 h-4 w-4" />
                    Nuevo filtro
                  </Button>
                }
              />
            ) : (
              <div className="space-y-2">
                {filters.map((filter) => (
                  <FilterCard
                    key={filter.id}
                    filter={filter}
                    active={activeFilterId === filter.id}
                    onClick={() =>
                      setActiveFilterId(activeFilterId === filter.id ? null : filter.id)
                    }
                    onEdit={() => {
                      setEditingFilter(filter);
                      setFilterFormOpen(true);
                    }}
                    onDelete={() => handleDeleteFilterFromCard(filter.id)}
                  />
                ))}
              </div>
            )}

            {/* Resultados del filtro activo */}
            {activeFilter && (
              <div className="mt-4 rounded-lg border border-border bg-card p-4">
                <FilterResultsView
                  key={activeFilter.id + JSON.stringify(activeFilter.query)}
                  filter={activeFilter}
                  onEdit={() => {
                    setEditingFilter(activeFilter);
                    setFilterFormOpen(true);
                  }}
                />
              </div>
            )}
          </div>

          {/* ─── SECCIÓN: Etiquetas ─── */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <TagIcon className="h-4 w-4 text-muted-foreground" />
                <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                  Etiquetas
                </h2>
              </div>
              <Button variant="ghost" size="sm" className="h-7 gap-1.5 text-xs" onClick={() => setShowTagForm(true)}>
                <Plus className="h-3.5 w-3.5" />
                Nueva etiqueta
              </Button>
            </div>

            {showTagForm && (
              <div className="flex items-center gap-3 rounded-lg border border-border bg-card p-3 mb-2">
                <Input
                  value={newTagName}
                  onChange={(e) => setNewTagName(e.target.value)}
                  placeholder="Nombre de la etiqueta"
                  className="h-8 flex-1"
                  autoFocus
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleCreateTag();
                    if (e.key === "Escape") setShowTagForm(false);
                  }}
                />
                <div className="flex flex-wrap gap-1.5">
                  {TAG_COLORS.map((c) => (
                    <ColorDot key={c} color={c} selected={newTagColor === c} onClick={() => setNewTagColor(c)} />
                  ))}
                </div>
                <div className="flex gap-1">
                  <Button size="icon" variant="ghost" className="h-7 w-7" onClick={handleCreateTag} disabled={!newTagName.trim()}>
                    <Check className="h-4 w-4" />
                  </Button>
                  <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => setShowTagForm(false)}>
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}

            {tagsLoading ? (
              <div className="space-y-2">
                {[1, 2, 3].map((i) => <div key={i} className="h-10 animate-pulse rounded-lg bg-muted" />)}
              </div>
            ) : tags.length === 0 && !showTagForm ? (
              <EmptyState
                title="Sin etiquetas"
                description="Crea etiquetas para organizar tus tareas."
                action={
                  <Button variant="outline" size="sm" onClick={() => setShowTagForm(true)}>
                    <Plus className="mr-2 h-4 w-4" />
                    Nueva etiqueta
                  </Button>
                }
              />
            ) : (
              <div className="space-y-2">
                {tags.map((tag) => (
                  <TagRow
                    key={tag.id}
                    tag={tag}
                    onSave={handleSaveTag}
                    onDelete={deleteTag}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Dialog crear/editar filtro */}
      <FilterFormDialog
        open={filterFormOpen}
        onOpenChange={(open) => {
          setFilterFormOpen(open);
          if (!open) setEditingFilter(null);
        }}
        tags={tags}
        projects={projects}
        initialData={
          editingFilter
            ? {
                id: editingFilter.id,
                name: editingFilter.name,
                color: editingFilter.color,
                query: editingFilter.query as FilterQuery,
              }
            : undefined
        }
        onSubmit={editingFilter ? handleUpdateFilter : handleCreateFilter}
        onDelete={editingFilter ? handleDeleteFilter : undefined}
      />
    </>
  );
}

/* ─── Página con Suspense boundary ─── */
export default function FiltersPage() {
  return (
    <div className="flex h-full flex-col">
      <header className="border-b border-border px-6 py-4">
        <h1 className="text-lg font-semibold">Filtros y Etiquetas</h1>
      </header>

      <Suspense fallback={
        <div className="flex-1 flex items-center justify-center">
          <div className="h-5 w-5 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        </div>
      }>
        <FiltersContent />
      </Suspense>
    </div>
  );
}
