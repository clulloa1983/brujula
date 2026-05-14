"use client";

import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { PROJECT_COLORS } from "@/types";
import type { ProjectWithChildren, ProjectType, ProjectView } from "@/types";

interface ProjectModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (data: ProjectFormData) => Promise<void>;
  initial?: ProjectWithChildren | null;
  projects: ProjectWithChildren[];
}

export interface ProjectFormData {
  name: string;
  color: string;
  type: ProjectType;
  parentId: string | null;
  isFavorite: boolean;
  defaultView: ProjectView;
}

const PROJECT_TYPES: { value: ProjectType; label: string }[] = [
  { value: "WORK", label: "Trabajo" },
  { value: "PERSONAL", label: "Personal" },
  { value: "SHOPPING", label: "Compras" },
  { value: "HOBBY", label: "Hobby" },
  { value: "CUSTOM", label: "Otro" },
];

const VIEW_OPTIONS: { value: ProjectView; label: string }[] = [
  { value: "LIST", label: "Lista" },
  { value: "BOARD", label: "Panel (Kanban)" },
  { value: "CALENDAR", label: "Calendario" },
];

export function ProjectModal({ open, onClose, onSave, initial, projects }: ProjectModalProps) {
  const [name, setName] = useState("");
  const [color, setColor] = useState("#808080");
  const [type, setType] = useState<ProjectType>("CUSTOM");
  const [parentId, setParentId] = useState<string | null>(null);
  const [isFavorite, setIsFavorite] = useState(false);
  const [defaultView, setDefaultView] = useState<ProjectView>("LIST");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setName(initial?.name ?? "");
      setColor(initial?.color ?? "#808080");
      setType(initial?.type ?? "CUSTOM");
      setParentId(initial?.parentId ?? null);
      setIsFavorite(initial?.isFavorite ?? false);
      setDefaultView(initial?.defaultView ?? "LIST");
    }
  }, [open, initial]);

  // Proyectos que pueden ser padre (solo nivel raíz, excluyendo el propio proyecto)
  const parentOptions = projects.filter(
    (p) => !p.parentId && p.id !== initial?.id
  );

  const handleSave = async () => {
    if (!name.trim()) return;
    setSaving(true);
    try {
      await onSave({ name: name.trim(), color, type, parentId, isFavorite, defaultView });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {initial ? "Editar proyecto" : "Añadir proyecto"}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {/* Nombre */}
          <div className="space-y-1.5">
            <Label htmlFor="project-name">Nombre</Label>
            <Input
              id="project-name"
              value={name}
              onChange={(e) => setName(e.target.value.slice(0, 120))}
              placeholder="Nombre del proyecto"
              maxLength={120}
              autoFocus
              onKeyDown={(e) => e.key === "Enter" && handleSave()}
            />
            <p className="text-right text-xs text-muted-foreground">{name.length}/120</p>
          </div>

          {/* Color */}
          <div className="space-y-1.5">
            <Label>Color</Label>
            <div className="flex flex-wrap gap-2">
              {PROJECT_COLORS.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  title={c.name}
                  onClick={() => setColor(c.value)}
                  className={cn(
                    "h-6 w-6 rounded-full border-2 transition-transform hover:scale-110",
                    color === c.value ? "border-foreground scale-110" : "border-transparent"
                  )}
                  style={{ backgroundColor: c.value }}
                />
              ))}
            </div>
          </div>

          {/* Tipo */}
          <div className="space-y-1.5">
            <Label>Tipo</Label>
            <Select value={type} onValueChange={(v) => setType(v as ProjectType)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PROJECT_TYPES.map((t) => (
                  <SelectItem key={t.value} value={t.value}>
                    {t.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Proyecto padre */}
          {parentOptions.length > 0 && (
            <div className="space-y-1.5">
              <Label>Proyecto padre</Label>
              <Select
                value={parentId ?? "none"}
                onValueChange={(v) => setParentId(v === "none" ? null : v)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Sin proyecto padre" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Sin proyecto padre</SelectItem>
                  {parentOptions.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Vista preferida */}
          <div className="space-y-1.5">
            <Label>Vista preferida</Label>
            <Select value={defaultView} onValueChange={(v) => setDefaultView(v as ProjectView)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {VIEW_OPTIONS.map((v) => (
                  <SelectItem key={v.value} value={v.value}>
                    {v.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Favorito */}
          <div className="flex items-center justify-between">
            <Label htmlFor="favorite-toggle" className="cursor-pointer">
              Añadir a Favoritos
            </Label>
            <Switch
              id="favorite-toggle"
              checked={isFavorite}
              onCheckedChange={setIsFavorite}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button onClick={handleSave} disabled={!name.trim() || saving}>
            {saving ? "Guardando…" : initial ? "Guardar cambios" : "Añadir proyecto"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
