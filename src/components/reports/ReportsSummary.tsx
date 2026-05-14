"use client";

import { Card, CardContent } from "@/components/ui/card";
import { CheckCircle2, CalendarCheck, TrendingUp, Flame } from "lucide-react";
import type { ReportsSummary as ReportsSummaryType } from "@/hooks/useReports";

interface ReportsSummaryProps {
  summary: ReportsSummaryType;
}

const cards = [
  {
    key: "total" as const,
    label: "Total completadas",
    icon: CheckCircle2,
    color: "text-emerald-500",
    bg: "bg-emerald-500/10",
  },
  {
    key: "today" as const,
    label: "Hoy",
    icon: CalendarCheck,
    color: "text-blue-500",
    bg: "bg-blue-500/10",
  },
  {
    key: "thisWeek" as const,
    label: "Esta semana",
    icon: TrendingUp,
    color: "text-violet-500",
    bg: "bg-violet-500/10",
  },
  {
    key: "streak" as const,
    label: "Racha actual",
    icon: Flame,
    color: "text-orange-500",
    bg: "bg-orange-500/10",
    suffix: "días",
  },
];

export function ReportsSummary({ summary }: ReportsSummaryProps) {
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {cards.map(({ key, label, icon: Icon, color, bg, suffix }) => (
        <Card key={key} size="sm" className="transition-shadow hover:shadow-md">
          <CardContent className="flex items-center gap-3">
            <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${bg}`}>
              <Icon className={`h-5 w-5 ${color}`} />
            </div>
            <div className="min-w-0">
              <p className="text-2xl font-bold tabular-nums leading-tight">
                {summary[key]}
                {suffix && (
                  <span className="ml-1 text-xs font-normal text-muted-foreground">
                    {suffix}
                  </span>
                )}
              </p>
              <p className="truncate text-xs text-muted-foreground">{label}</p>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
