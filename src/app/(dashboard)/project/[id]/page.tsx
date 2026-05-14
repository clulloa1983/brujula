"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Hash, Star, Pencil, Trash2, Plus, ChevronDown,
  List, LayoutGrid, CalendarDays,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { EmptyState } from "@/components/common/EmptyState";
import { TaskList } from "@/components/tasks/TaskList";
import { TaskForm } from "@/components/tasks/TaskForm";
import { SectionHeader } from "@/components/projects/SectionHeader";
import { KanbanBoard } from "@/components/projects/KanbanBoard";
import { ProjectCalendar } from "@/components/projects/ProjectCalendar";
import { ProjectModal, type ProjectFormData } from "@/components/projects/ProjectModal";
import { useProjects } from "@/hooks/useProjects";
import { useTasks } from "@/hooks/useTasks";
import { useTaskFormTrigger } from "@/hooks/useTaskFormTrigger";
import { cn } from "@/lib/utils";
import type { Section, Priority, ProjectView, TaskStatus } from "@/types";

interface SectionState {
  data: Section;
  collapsed: boolean;
}

const VIEW_TABS: { value: ProjectView; label: string; icon: React.ElementType }[] = [
  { value: "LIST", label: "Lista", icon: List },
  { value: "BOARD", label: "Panel", icon: LayoutGrid },
  { value: "CALENDAR", label: "Calendario", icon: CalendarDays },
];

export default function ProjectPage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const { projects, updateProject, deleteProject, toggleFavorite } = useProjects({ autoFetch: false });
  const {
    tasks, isLoading, fetchTasks, createTask, updateTask, completeTask, deleteTask, duplicateTask, reorderTasks,
  } = useTasks({ projectId: params.id, autoFetch: true });

  const [sections, setSections] = useState<SectionState[]>([]);
  const [addingSection, setAddingSection] = useState(false);
  const [newSectionName, setNewSectionName] = useState("");
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [openFormId, setOpenFormId] = useState<string | null>(null);

  // Busca en proyectos raíz y también en subproyectos (nivel 1)
  const project =
    projects.find((p) => p.id === params.id) ??
    projects.flatMap((p) => p.children ?? []).find((c) => c.id === params.id);

  // Vista activa — se inicializa con defaultView del proyecto
  const [view, setView] = useState<ProjectView>(project?.defaultView ?? "LIST");

  const formAnchorRef = useTaskFormTrigger(useCallback(() => {
    setView("LIST");
    setOpenFormId("no-section");
  }, []));

  // Sincronizar vista cuando el proyecto carga por primera vez
  useEffect(() => {
    if (project && view === "LIST" && project.defaultView !== "LIST") {
      setView(project.defaultView);
    }
  // Solo en el primer render con proyecto disponible
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project?.id]);

  // Cargar secciones del proyecto
  const fetchSections = useCallback(async () => {
    const res = await fetch(`/api/sections?projectId=${params.id}`);
    if (!res.ok) return;
    const data: Section[] = await res.json();
    setSections(data.map((s) => ({ data: s, collapsed: s.collapsed })));
  }, [params.id]);

  useEffect(() => {
    fetchSections();
  }, [fetchSections]);

  // Cambiar vista y persistir en el proyecto
  const handleViewChange = async (newView: ProjectView) => {
    setView(newView);
    if (project) {
      await fetch(`/api/projects/${project.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ defaultView: newView }),
      });
    }
  };

  // Tareas sin sección
  const unsectionedTasks = tasks.filter((t) => !t.sectionId);

  // Tareas por sección
  const tasksBySection = (sectionId: string) =>
    tasks.filter((t) => t.sectionId === sectionId);

  // Añadir sección
  const handleAddSection = async () => {
    const name = newSectionName.trim();
    if (!name) return;
    const res = await fetch("/api/sections", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, projectId: params.id }),
    });
    if (!res.ok) return;
    const section: Section = await res.json();
    setSections((prev) => [...prev, { data: section, collapsed: false }]);
    setNewSectionName("");
    setAddingSection(false);
  };

  // Renombrar sección
  const handleRenameSection = async (id: string, name: string) => {
    await fetch(`/api/sections/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    setSections((prev) =>
      prev.map((s) => s.data.id === id ? { ...s, data: { ...s.data, name } } : s)
    );
  };

  // Eliminar sección
  const handleDeleteSection = async (id: string) => {
    await fetch(`/api/sections/${id}`, { method: "DELETE" });
    setSections((prev) => prev.filter((s) => s.data.id !== id));
    fetchTasks();
  };

  // Colapsar/expandir sección
  const handleToggleSection = async (id: string) => {
    setSections((prev) =>
      prev.map((s) => {
        if (s.data.id !== id) return s;
        const collapsed = !s.collapsed;
        fetch(`/api/sections/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ collapsed }),
        });
        return { ...s, collapsed };
      })
    );
  };

  // Editar proyecto
  const handleEditProject = async (data: ProjectFormData) => {
    if (!project) return;
    await updateProject(project.id, data);
    if (data.defaultView) setView(data.defaultView);
  };

  // Eliminar proyecto
  const handleDeleteProject = async () => {
    if (!project) return;
    await deleteProject(project.id);
    toast.success("Proyecto eliminado");
    router.push("/inbox");
  };

  // Crear tarea
  const handleCreateTask = async (data: {
    title: string; description?: string; priority?: Priority;
    scheduledAt?: Date | null; projectId?: string | null;
    sectionId?: string | null; tagIds?: string[];
  }) => {
    await createTask({ ...data, projectId: params.id });
  };

  // Actualizar status (para Kanban)
  const handleUpdateStatus = async (id: string, status: TaskStatus) => {
    await updateTask(id, { status } as Parameters<typeof updateTask>[1]);
  };

  // Abrir formulario en el día seleccionado del calendario
  const handleCalendarDaySelect = (_date: Date) => {
    setView("LIST");
    // El formulario de añadir tarea se abrirá en la vista Lista
    setOpenFormId("no-section");
  };

  if (!project && projects.length > 0) {
    return (
      <div className="flex h-full flex-col items-center justify-center">
        <EmptyState
          icon={<Hash className="h-12 w-12" />}
          title="Proyecto no encontrado"
          description="Este proyecto no existe o fue eliminado."
        />
      </div>
    );
  }

  const projectColor = project?.color ?? "#808080";
  const totalTasks = tasks.length;

  return (
    <div className="flex h-full flex-col">
      {/* Header del proyecto */}
      <header className="border-b border-border px-6 py-3">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 min-w-0">
            <Hash className="h-5 w-5 shrink-0" style={{ color: projectColor }} />
            <h1 className="truncate text-lg font-semibold">
              {project?.name ?? "Proyecto"}
            </h1>
            {project?.isFavorite && (
              <Star className="h-4 w-4 shrink-0 fill-current text-amber-400" />
            )}
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {/* Selector de vista */}
            <div className="flex items-center rounded-md border border-border bg-muted/50 p-0.5">
              {VIEW_TABS.map(({ value, label, icon: Icon }) => (
                <Tooltip key={value}>
                  <TooltipTrigger render={<span className="inline-flex" />}>
                    <button
                      type="button"
                      onClick={() => handleViewChange(value)}
                      className={cn(
                        "flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium transition-colors",
                        view === value
                          ? "bg-background text-foreground shadow-sm"
                          : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">{label}</span>
                    </button>
                  </TooltipTrigger>
                  <TooltipContent className="sm:hidden">{label}</TooltipContent>
                </Tooltip>
              ))}
            </div>

            {/* Favorito */}
            {project && (
              <Tooltip>
                <TooltipTrigger render={<span className="inline-flex" />}>
                  <Button
                    variant="ghost" size="icon"
                    className="h-8 w-8 text-muted-foreground hover:text-amber-400"
                    onClick={() => toggleFavorite(project.id)}
                  >
                    <Star
                      className="h-4 w-4"
                      fill={project.isFavorite ? "currentColor" : "none"}
                      style={project.isFavorite ? { color: "#f59e0b" } : undefined}
                    />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  {project.isFavorite ? "Quitar de favoritos" : "Añadir a favoritos"}
                </TooltipContent>
              </Tooltip>
            )}

            {/* Menú opciones */}
            <DropdownMenu>
              <DropdownMenuTrigger render={<span className="inline-flex" />}>
                <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground">
                  <ChevronDown className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-44">
                <DropdownMenuItem onClick={() => setEditModalOpen(true)}>
                  <Pencil className="mr-2 h-4 w-4" />
                  Editar proyecto
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  className="text-destructive focus:text-destructive"
                  onClick={handleDeleteProject}
                >
                  <Trash2 className="mr-2 h-4 w-4" />
                  Eliminar proyecto
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* Subproyectos */}
        {project?.children && project.children.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-2">
            {project.children.map((child) => (
              <button
                key={child.id}
                onClick={() => router.push(`/project/${child.id}`)}
                className="flex items-center gap-1 rounded-full border border-border px-2.5 py-0.5 text-xs text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
              >
                <Hash className="h-3 w-3" style={{ color: child.color }} />
                {child.name}
                {(child._count?.tasks ?? 0) > 0 && (
                  <span className="ml-1 rounded-full bg-muted px-1.5">{child._count?.tasks}</span>
                )}
              </button>
            ))}
          </div>
        )}
      </header>

      {/* ── Vista Lista ── */}
      {view === "LIST" && (
        <div className="flex-1 overflow-auto px-6 py-4">
          <div className="mx-auto max-w-2xl space-y-2">

            {/* Tareas sin sección */}
            {unsectionedTasks.length > 0 && (
              <TaskList
                tasks={unsectionedTasks}
                projects={projects}
                onComplete={completeTask}
                onDelete={deleteTask}
                onUpdate={updateTask}
                onDuplicate={duplicateTask}
                onCreateTask={handleCreateTask}
                onReorder={reorderTasks}
              />
            )}

            {/* Formulario para tareas sin sección */}
            <div ref={formAnchorRef}>
              {openFormId === "no-section" ? (
                <TaskForm
                  projectId={params.id}
                  sectionId={null}
                  onSubmit={async (data) => {
                    await handleCreateTask(data);
                    setOpenFormId(null);
                  }}
                  onCancel={() => setOpenFormId(null)}
                />
              ) : (
                <button
                  type="button"
                  onClick={() => setOpenFormId("no-section")}
                  className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-sm text-muted-foreground/60 hover:text-muted-foreground transition-colors group"
                >
                  <Plus className="h-4 w-4 opacity-0 group-hover:opacity-100 transition-opacity" />
                  Añadir tarea
                </button>
              )}
            </div>

            {/* Secciones */}
            {sections.map(({ data: section, collapsed }) => {
              const sectionTasks = tasksBySection(section.id);
              return (
                <div key={section.id} className="pt-4">
                  <SectionHeader
                    section={section}
                    taskCount={sectionTasks.length}
                    collapsed={collapsed}
                    onToggle={() => handleToggleSection(section.id)}
                    onRename={(name) => handleRenameSection(section.id, name)}
                    onDelete={() => handleDeleteSection(section.id)}
                  />

                  {!collapsed && (
                    <div className="animate-in fade-in slide-in-from-top-1 duration-200 pl-6 pt-1">
                      <TaskList
                        tasks={sectionTasks}
                        projects={projects}
                        onComplete={completeTask}
                        onDelete={deleteTask}
                        onUpdate={updateTask}
                        onDuplicate={duplicateTask}
                        onCreateTask={(data) =>
                          handleCreateTask({ ...data, sectionId: section.id })
                        }
                        onReorder={reorderTasks}
                      />

                      {openFormId === section.id ? (
                        <TaskForm
                          projectId={params.id}
                          sectionId={section.id}
                          onSubmit={async (data) => {
                            await handleCreateTask({ ...data, sectionId: section.id });
                            setOpenFormId(null);
                          }}
                          onCancel={() => setOpenFormId(null)}
                        />
                      ) : (
                        <button
                          type="button"
                          onClick={() => setOpenFormId(section.id)}
                          className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-sm text-muted-foreground/60 hover:text-muted-foreground transition-colors group"
                        >
                          <Plus className="h-4 w-4 opacity-0 group-hover:opacity-100 transition-opacity" />
                          Añadir tarea
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}

            {/* Estado vacío */}
            {totalTasks === 0 && sections.length === 0 && !isLoading && (
              <div className="py-8">
                <EmptyState
                  icon={<Hash className="h-10 w-10" />}
                  title="Sin tareas en este proyecto"
                  description='Haz clic en "Añadir tarea" para empezar.'
                />
              </div>
            )}

            {/* Añadir sección */}
            <div className="pt-6">
              {addingSection ? (
                <div className="flex items-center gap-2">
                  <input
                    value={newSectionName}
                    onChange={(e) => setNewSectionName(e.target.value.slice(0, 120))}
                    placeholder="Nombre de la sección"
                    autoFocus
                    className="flex-1 rounded-md border border-border bg-background px-3 py-1.5 text-sm outline-none focus:border-primary"
                    onKeyDown={(e) => {
                      if (e.key === "Enter") handleAddSection();
                      if (e.key === "Escape") { setAddingSection(false); setNewSectionName(""); }
                    }}
                  />
                  <Button size="sm" className="h-8 text-xs" onClick={handleAddSection} disabled={!newSectionName.trim()}>
                    Añadir
                  </Button>
                  <Button variant="ghost" size="sm" className="h-8 text-xs"
                    onClick={() => { setAddingSection(false); setNewSectionName(""); }}>
                    Cancelar
                  </Button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setAddingSection(true)}
                  className="flex w-full items-center justify-center gap-1.5 rounded-md border border-dashed border-border py-1.5 text-xs text-muted-foreground/60 hover:border-border hover:text-muted-foreground transition-colors"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Añadir sección
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── Vista Kanban ── */}
      {view === "BOARD" && (
        <div className="flex-1 overflow-hidden">
          <KanbanBoard
            tasks={tasks}
            projects={projects}
            projectId={params.id}
            onUpdateStatus={handleUpdateStatus}
            onDelete={deleteTask}
            onUpdate={updateTask}
            onDuplicate={duplicateTask}
            onCreateTask={handleCreateTask}
          />
        </div>
      )}

      {/* ── Vista Calendario ── */}
      {view === "CALENDAR" && (
        <div className="flex-1 overflow-hidden">
          <ProjectCalendar
            tasks={tasks}
            onSelectDay={handleCalendarDaySelect}
          />
        </div>
      )}

      {/* Modal editar proyecto */}
      <ProjectModal
        open={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        onSave={handleEditProject}
        initial={project}
        projects={projects}
      />
    </div>
  );
}
