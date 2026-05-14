"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Plus, Star, Hash } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { ProjectWithChildren } from "@/types";

interface SidebarProjectsProps {
  projects: ProjectWithChildren[];
  collapsed?: boolean;
  onNewProject?: () => void;
}

interface ProjectItemProps {
  project: ProjectWithChildren;
  depth?: number;
  collapsed?: boolean;
}

function ProjectItem({ project, depth = 0, collapsed }: ProjectItemProps) {
  const pathname = usePathname();
  const isActive = pathname === `/project/${project.id}`;
  const count = project._count?.tasks ?? 0;

  const linkClass = cn(
    "group flex items-center gap-2 rounded-md px-2 py-1.5 text-sm transition-colors",
    "hover:bg-accent hover:text-accent-foreground",
    isActive ? "bg-accent text-accent-foreground font-medium" : "text-muted-foreground",
    depth === 1 && "ml-4"
  );

  const linkContent = (
    <Link href={`/project/${project.id}`} className={linkClass}>
      {project.isFavorite ? (
        <Star className="h-3.5 w-3.5 shrink-0 fill-current text-amber-400" />
      ) : (
        <Hash className="h-3.5 w-3.5 shrink-0" style={{ color: project.color }} />
      )}
      {!collapsed && (
        <>
          <span className="flex-1 truncate">{project.name}</span>
          {count > 0 && (
            <span className="text-xs text-muted-foreground">{count}</span>
          )}
        </>
      )}
    </Link>
  );

  return (
    <div>
      {collapsed ? (
        <Tooltip>
          <TooltipTrigger render={<span className="block" />}>
            {linkContent}
          </TooltipTrigger>
          <TooltipContent side="right">{project.name}</TooltipContent>
        </Tooltip>
      ) : (
        linkContent
      )}
      {!collapsed &&
        project.children?.map((child) => (
          <ProjectItem key={child.id} project={child} depth={1} collapsed={collapsed} />
        ))}
    </div>
  );
}

export function SidebarProjects({ projects, collapsed, onNewProject }: SidebarProjectsProps) {
  const favorites = projects.filter((p) => p.isFavorite);
  const rest = projects.filter((p) => !p.isFavorite && !p.parentId);

  return (
    <div className="flex flex-col gap-1">
      {/* Encabezado */}
      {!collapsed ? (
        <div className="flex items-center justify-between px-2 py-1">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Mis Proyectos
          </span>
          <Tooltip>
            <TooltipTrigger render={<span className="inline-flex" />}>
              <Button
                variant="ghost"
                size="icon"
                className="h-5 w-5 text-muted-foreground hover:text-foreground"
                onClick={onNewProject}
              >
                <Plus className="h-3.5 w-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Añadir proyecto</TooltipContent>
          </Tooltip>
        </div>
      ) : (
        <Tooltip>
          <TooltipTrigger render={<span className="flex justify-center" />}>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-muted-foreground hover:text-foreground"
              onClick={onNewProject}
            >
              <Plus className="h-4 w-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="right">Añadir proyecto</TooltipContent>
        </Tooltip>
      )}

      <div className="space-y-0.5 px-2">
        {favorites.map((p) => (
          <ProjectItem key={p.id} project={p} collapsed={collapsed} />
        ))}

        {favorites.length > 0 && rest.length > 0 && !collapsed && (
          <div className="my-1 border-t border-border" />
        )}

        {rest.map((p) => (
          <ProjectItem key={p.id} project={p} collapsed={collapsed} />
        ))}

        {projects.length === 0 && !collapsed && (
          <p className="px-2 py-2 text-xs text-muted-foreground">
            Sin proyectos aún
          </p>
        )}
      </div>
    </div>
  );
}
