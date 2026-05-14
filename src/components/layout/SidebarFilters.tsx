"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ListFilter } from "lucide-react";
import { cn } from "@/lib/utils";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useFilters } from "@/hooks/useFilters";

interface SidebarFiltersProps {
  collapsed?: boolean;
}

export function SidebarFilters({ collapsed }: SidebarFiltersProps) {
  const { filters, fetchFilters } = useFilters();
  const pathname = usePathname();

  // Refrescar filtros cuando se navega a la página de filtros
  useEffect(() => {
    if (pathname === "/filters") fetchFilters();
  }, [pathname, fetchFilters]);

  if (filters.length === 0) return null;

  return (
    <div className="space-y-0.5 px-2">
      {!collapsed && (
        <div className="flex items-center gap-2 px-2 py-1">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/60">
            Filtros
          </span>
        </div>
      )}
      {filters.map((filter) => {
        const href = `/filters?id=${filter.id}`;
        const color = filter.color ?? "#808080";

        const linkContent = (
          <Link
            href={href}
            className={cn(
              "flex items-center gap-2.5 rounded-md px-2 py-1.5 text-sm transition-colors",
              "hover:bg-accent hover:text-accent-foreground",
              "text-muted-foreground"
            )}
          >
            <span
              className="flex h-4 w-4 shrink-0 items-center justify-center rounded text-white"
              style={{ backgroundColor: color }}
            >
              <ListFilter className="h-2.5 w-2.5" />
            </span>
            {!collapsed && (
              <span className="flex-1 truncate">{filter.name}</span>
            )}
          </Link>
        );

        if (collapsed) {
          return (
            <Tooltip key={filter.id}>
              <TooltipTrigger render={<span className="block" />}>
                {linkContent}
              </TooltipTrigger>
              <TooltipContent side="right">{filter.name}</TooltipContent>
            </Tooltip>
          );
        }

        return <div key={filter.id}>{linkContent}</div>;
      })}
    </div>
  );
}
