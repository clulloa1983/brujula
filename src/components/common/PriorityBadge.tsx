import { Flag } from "lucide-react";
import { cn } from "@/lib/utils";
import { PRIORITY_CONFIG } from "@/types";
import type { Priority } from "@/types";

interface PriorityBadgeProps {
  priority: Priority;
  showLabel?: boolean;
  size?: "sm" | "md";
  className?: string;
}

export function PriorityBadge({ priority, showLabel = false, size = "sm", className }: PriorityBadgeProps) {
  const cfg = PRIORITY_CONFIG[priority];
  if (priority === "P4" && !showLabel) return null;

  return (
    <span
      className={cn("inline-flex items-center gap-1", className)}
      style={{ color: cfg.color }}
    >
      <Flag className={cn(size === "sm" ? "h-3 w-3" : "h-4 w-4")} />
      {showLabel && (
        <span className={cn("font-medium", size === "sm" ? "text-xs" : "text-sm")}>
          {cfg.label}
        </span>
      )}
    </span>
  );
}
