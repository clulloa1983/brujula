"use client";

import { Plus, Search, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { SidebarNav } from "./SidebarNav";
import { SidebarProjects } from "./SidebarProjects";
import { SidebarFilters } from "./SidebarFilters";
import { ThemeToggle } from "./ThemeToggle";
import { useUiStore } from "@/store/uiStore";
import { useProjectStore } from "@/store/projectStore";

interface SidebarProps {
  onAddTask?: () => void;
  onOpenSearch?: () => void;
  onNewProject?: () => void;
  forceMobileExpanded?: boolean;
}

export function Sidebar({ onAddTask, onOpenSearch, onNewProject, forceMobileExpanded }: SidebarProps) {
  const { sidebarOpen, toggleSidebar } = useUiStore();
  const { projects } = useProjectStore();
  const collapsed = forceMobileExpanded ? false : !sidebarOpen;

  return (
    <aside
      className={cn(
        "flex h-screen flex-col border-r border-border bg-sidebar text-sidebar-foreground transition-all duration-200",
        collapsed ? "w-14" : "w-60"
      )}
    >
      {/* Botón colapsar */}
      <div className={cn("flex items-center px-2 pt-3 pb-1", collapsed ? "justify-center" : "justify-end")}>
        <Tooltip>
          <TooltipTrigger render={<span className="inline-flex" />}>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 text-muted-foreground hover:text-foreground"
              onClick={toggleSidebar}
            >
              {collapsed ? (
                <PanelLeftOpen className="h-4 w-4" />
              ) : (
                <PanelLeftClose className="h-4 w-4" />
              )}
            </Button>
          </TooltipTrigger>
          <TooltipContent side="right">
            {collapsed ? "Expandir sidebar" : "Colapsar sidebar"}
          </TooltipContent>
        </Tooltip>
      </div>

      <ScrollArea className="flex-1 overflow-hidden">
        <div className="space-y-1 py-2">
          {/* CTA — Añadir tarea */}
          <div className={cn("px-2", collapsed && "flex justify-center")}>
            {collapsed ? (
              <Tooltip>
                <TooltipTrigger render={<span className="inline-flex" />}>
                  <Button
                    size="icon"
                    className="h-8 w-8 font-medium"
                    onClick={onAddTask}
                  >
                    <Plus className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="right">
                  Añadir tarea <span className="ml-1 text-muted-foreground">Q</span>
                </TooltipContent>
              </Tooltip>
            ) : (
              <Button
                className="w-full justify-start gap-2 font-medium"
                onClick={onAddTask}
              >
                <Plus className="h-4 w-4 shrink-0" />
                Añadir tarea
              </Button>
            )}
          </div>

          {/* Buscador */}
          <div className={cn("px-2", collapsed && "flex justify-center")}>
            {collapsed ? (
              <Tooltip>
                <TooltipTrigger render={<span className="inline-flex" />}>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-muted-foreground hover:text-foreground"
                    onClick={onOpenSearch}
                  >
                    <Search className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="right">
                  Buscar <kbd className="ml-1 text-xs">Ctrl+K</kbd>
                </TooltipContent>
              </Tooltip>
            ) : (
              <Button
                variant="ghost"
                className="w-full justify-start gap-2 text-muted-foreground hover:text-foreground"
                onClick={onOpenSearch}
              >
                <Search className="h-4 w-4 shrink-0" />
                <span className="flex flex-1 items-center justify-between text-sm">
                  Buscar
                  <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 text-[10px] font-mono">
                    ⌃K
                  </kbd>
                </span>
              </Button>
            )}
          </div>

          <Separator className="mx-2 my-1 w-auto" />

          {/* Navegación principal */}
          <SidebarNav collapsed={collapsed} />

          <Separator className="mx-2 my-2 w-auto" />

          {/* Filtros guardados */}
          <SidebarFilters collapsed={collapsed} />

          <Separator className="mx-2 my-2 w-auto" />

          {/* Proyectos */}
          <SidebarProjects
            projects={projects}
            collapsed={collapsed}
            onNewProject={onNewProject}
          />
        </div>
      </ScrollArea>

      {/* Footer */}
      <div
        className={cn(
          "flex items-center border-t border-border px-2 py-2",
          collapsed ? "justify-center" : "justify-between"
        )}
      >
        <ThemeToggle />
        {!collapsed && (
          <span className="text-xs text-muted-foreground">Brújula</span>
        )}
      </div>
    </aside>
  );
}
