"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Inbox,
  CalendarCheck,
  CalendarDays,
  Calendar,
  FileText,
  Tag,
  BarChart2,
  Settings,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

const navItems: {
  href: string;
  label: string;
  icon: React.ElementType;
  shortcut?: string;
}[] = [
  { href: "/inbox", label: "Bandeja de entrada", icon: Inbox, shortcut: "1" },
  { href: "/today", label: "Hoy", icon: CalendarCheck, shortcut: "2" },
  { href: "/upcoming", label: "Próximo", icon: CalendarDays, shortcut: "3" },
  { href: "/filters", label: "Filtros y Etiquetas", icon: Tag },
  { href: "/calendar", label: "Calendario", icon: Calendar },
  { href: "/notes", label: "Notas", icon: FileText },
  { href: "/reports", label: "Reportes", icon: BarChart2 },
];

interface SidebarNavProps {
  collapsed?: boolean;
  inboxCount?: number;
  todayCount?: number;
}

export function SidebarNav({ collapsed, inboxCount = 0, todayCount = 0 }: SidebarNavProps) {
  const pathname = usePathname();

  const getBadge = (href: string) => {
    if (href === "/inbox" && inboxCount > 0) return inboxCount;
    if (href === "/today" && todayCount > 0) return todayCount;
    return null;
  };

  const linkClass = (href: string) =>
    cn(
      "flex items-center gap-2.5 rounded-md px-2 py-1.5 text-sm transition-colors",
      "hover:bg-accent hover:text-accent-foreground",
      pathname === href
        ? "bg-accent text-accent-foreground font-medium"
        : "text-muted-foreground"
    );

  return (
    <nav className="space-y-0.5 px-2">
      {navItems.map(({ href, label, icon: Icon, shortcut }) => {
        const badge = getBadge(href);

        const linkContent = (
          <Link href={href} className={linkClass(href)}>
            <Icon className="h-4 w-4 shrink-0" />
            {!collapsed && (
              <>
                <span className="flex-1 truncate">{label}</span>
                {badge !== null && (
                  <Badge
                    variant="secondary"
                    className="h-4 min-w-4 px-1 text-[10px] leading-none"
                  >
                    {badge}
                  </Badge>
                )}
              </>
            )}
          </Link>
        );

        if (collapsed) {
          return (
            <Tooltip key={href}>
              <TooltipTrigger render={<span className="block" />}>
                {linkContent}
              </TooltipTrigger>
              <TooltipContent side="right">
                {label}
                {shortcut && (
                  <span className="ml-2 text-xs opacity-60">{shortcut}</span>
                )}
              </TooltipContent>
            </Tooltip>
          );
        }

        return <div key={href}>{linkContent}</div>;
      })}

      {/* Settings — separado */}
      <div className="pt-1">
        {collapsed ? (
          <Tooltip>
            <TooltipTrigger render={<span className="block" />}>
              <Link href="/settings" className={linkClass("/settings")}>
                <Settings className="h-4 w-4 shrink-0" />
              </Link>
            </TooltipTrigger>
            <TooltipContent side="right">Configuración</TooltipContent>
          </Tooltip>
        ) : (
          <Link href="/settings" className={linkClass("/settings")}>
            <Settings className="h-4 w-4 shrink-0" />
            <span className="flex-1 truncate">Configuración</span>
          </Link>
        )}
      </div>
    </nav>
  );
}
