"use client";

import { cn } from "@/lib/utils";
import { SourceIcon } from "@/components/calendar/SourceIcon";

export type CalendarSourceType = "GOOGLE" | "OUTLOOK" | "LOCAL";

const SOURCES: { key: CalendarSourceType; label: string; color: string }[] = [
  { key: "GOOGLE", label: "Google", color: "#22c55e" },
  { key: "OUTLOOK", label: "Outlook", color: "#3b82f6" },
  { key: "LOCAL", label: "Local", color: "#808080" },
];

interface CalendarSourceFilterProps {
  activeSources: Set<CalendarSourceType>;
  onToggle: (source: CalendarSourceType) => void;
  googleConnected: boolean | null;
  outlookConnected: boolean | null;
}

export function CalendarSourceFilter({
  activeSources,
  onToggle,
  googleConnected,
  outlookConnected,
}: CalendarSourceFilterProps) {
  return (
    <div className="flex items-center gap-1.5">
      {SOURCES.map(({ key, label, color }) => {
        if (key === "GOOGLE" && !googleConnected) return null;
        if (key === "OUTLOOK" && !outlookConnected) return null;

        const active = activeSources.has(key);
        return (
          <button
            key={key}
            type="button"
            onClick={() => onToggle(key)}
            className={cn(
              "flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-all",
              active
                ? "border-border bg-muted/60 text-foreground"
                : "border-transparent text-muted-foreground/50 line-through opacity-60 hover:opacity-80"
            )}
          >
            <span
              className={cn("h-2 w-2 rounded-full shrink-0 transition-opacity", !active && "opacity-40")}
              style={{ backgroundColor: color }}
            />
            <SourceIcon source={key} className="h-3 w-3" />
            {label}
          </button>
        );
      })}
    </div>
  );
}
