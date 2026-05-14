"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { WeeklyDataPoint, MonthlyDataPoint } from "@/hooks/useReports";

interface ProductivityChartProps {
  chartData: (WeeklyDataPoint | MonthlyDataPoint)[];
  period: "weekly" | "monthly";
  onPeriodChange: (period: "weekly" | "monthly") => void;
}

function CustomTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: { value: number }[];
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-border bg-card px-3 py-2 text-xs shadow-md">
      <p className="font-medium text-card-foreground">{label}</p>
      <p className="text-muted-foreground">
        {payload[0].value} {payload[0].value === 1 ? "tarea" : "tareas"}
      </p>
    </div>
  );
}

export function ProductivityChart({
  chartData,
  period,
  onPeriodChange,
}: ProductivityChartProps) {
  const maxCount = Math.max(...chartData.map((d) => d.count), 1);

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between">
        <CardTitle>Productividad</CardTitle>
        <Tabs
          value={period}
          onValueChange={(v) => onPeriodChange(v as "weekly" | "monthly")}
        >
          <TabsList>
            <TabsTrigger value="weekly">Semanal</TabsTrigger>
            <TabsTrigger value="monthly">Mensual</TabsTrigger>
          </TabsList>
        </Tabs>
      </CardHeader>
      <CardContent>
        {chartData.every((d) => d.count === 0) ? (
          <div className="flex h-[240px] items-center justify-center text-sm text-muted-foreground">
            Sin tareas completadas en este período
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={chartData} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                className="stroke-border"
              />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 12 }}
                tickLine={false}
                axisLine={false}
                className="fill-muted-foreground"
              />
              <YAxis
                tick={{ fontSize: 12 }}
                tickLine={false}
                axisLine={false}
                allowDecimals={false}
                domain={[0, Math.ceil(maxCount * 1.1)]}
                className="fill-muted-foreground"
              />
              <Tooltip
                content={<CustomTooltip />}
                cursor={{ className: "fill-muted/50" }}
              />
              <Bar
                dataKey="count"
                fill="oklch(0.6 0.16 264)"
                radius={[4, 4, 0, 0]}
                maxBarSize={48}
              />
            </BarChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  );
}
