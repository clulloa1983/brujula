"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Flag } from "lucide-react";
import type { PriorityBreakdown as PriorityBreakdownType } from "@/hooks/useReports";

interface PriorityBreakdownProps {
  data: PriorityBreakdownType;
}

const PRIORITY_CONFIG = [
  { key: "P1" as const, label: "Urgente", color: "#ef4444" },
  { key: "P2" as const, label: "Alta", color: "#f97316" },
  { key: "P3" as const, label: "Media", color: "#3b82f6" },
  { key: "P4" as const, label: "Sin prioridad", color: "#9ca3af" },
];

export function PriorityBreakdown({ data }: PriorityBreakdownProps) {
  const total = data.P1 + data.P2 + data.P3 + data.P4;

  if (total === 0) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Por prioridad</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {PRIORITY_CONFIG.map(({ key, label, color }) => {
            const count = data[key];
            const pct = total > 0 ? Math.round((count / total) * 100) : 0;
            return (
              <div
                key={key}
                className="flex flex-col items-center gap-1.5 rounded-lg bg-muted/50 p-3"
              >
                <Flag className="h-4 w-4" style={{ color }} />
                <span className="text-xl font-bold tabular-nums">{count}</span>
                <span className="text-[11px] text-muted-foreground">
                  {label} ({pct}%)
                </span>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
