"use client";

import { useReports } from "@/hooks/useReports";
import { ReportsSummary } from "@/components/reports/ReportsSummary";
import { ProductivityChart } from "@/components/reports/ProductivityChart";
import { StreakCounter } from "@/components/reports/StreakCounter";
import { ProjectBreakdown } from "@/components/reports/ProjectBreakdown";
import { PriorityBreakdown } from "@/components/reports/PriorityBreakdown";
import { EmptyState } from "@/components/common/EmptyState";
import { BarChart2, Loader2, RefreshCw } from "lucide-react";

export default function ReportsPage() {
  const { data, isLoading, period, setPeriod, chartData, refetch } = useReports();

  if (isLoading) {
    return (
      <div className="flex h-full flex-col">
        <Header onRefresh={refetch} />
        <div className="flex flex-1 items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      </div>
    );
  }

  if (!data || data.summary.total === 0) {
    return (
      <div className="flex h-full flex-col">
        <Header onRefresh={refetch} />
        <div className="flex-1 px-6 py-4">
          <EmptyState
            icon={<BarChart2 className="h-12 w-12" />}
            title="Sin datos aún"
            description="Completa tareas para ver tu productividad."
          />
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col">
      <Header onRefresh={refetch} />
      <div className="flex-1 space-y-4 overflow-y-auto px-6 py-4">
        <ReportsSummary summary={data.summary} />

        <ProductivityChart
          chartData={chartData}
          period={period}
          onPeriodChange={setPeriod}
        />

        <div className="grid gap-4 md:grid-cols-2">
          <StreakCounter
            streak={data.summary.streak}
            bestStreak={data.summary.bestStreak}
          />
          <ProjectBreakdown data={data.projectBreakdown} />
        </div>

        <PriorityBreakdown data={data.priorityBreakdown} />
      </div>
    </div>
  );
}

function Header({ onRefresh }: { onRefresh: () => void }) {
  return (
    <header className="flex items-center justify-between border-b border-border px-6 py-4">
      <h1 className="text-lg font-semibold">Reportes</h1>
      <button
        onClick={onRefresh}
        className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        title="Actualizar datos"
      >
        <RefreshCw className="h-4 w-4" />
      </button>
    </header>
  );
}
