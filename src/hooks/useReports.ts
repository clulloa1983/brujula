"use client";

import { useState, useEffect, useCallback } from "react";

export interface ReportsSummary {
  total: number;
  today: number;
  thisWeek: number;
  streak: number;
  bestStreak: number;
}

export interface WeeklyDataPoint {
  label: string;
  count: number;
}

export interface MonthlyDataPoint {
  label: string;
  count: number;
}

export interface ProjectBreakdownItem {
  name: string;
  color: string;
  count: number;
}

export interface PriorityBreakdown {
  P1: number;
  P2: number;
  P3: number;
  P4: number;
}

export interface ReportsData {
  summary: ReportsSummary;
  weeklyData: WeeklyDataPoint[];
  monthlyData: MonthlyDataPoint[];
  projectBreakdown: ProjectBreakdownItem[];
  priorityBreakdown: PriorityBreakdown;
}

export function useReports() {
  const [data, setData] = useState<ReportsData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [period, setPeriod] = useState<"weekly" | "monthly">("weekly");

  const fetchReports = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/reports");
      if (!res.ok) throw new Error("Error al obtener reportes");
      const json: ReportsData = await res.json();
      setData(json);
    } catch {
      setData(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  const chartData = data
    ? period === "weekly"
      ? data.weeklyData
      : data.monthlyData
    : [];

  return {
    data,
    isLoading,
    period,
    setPeriod,
    chartData,
    refetch: fetchReports,
  };
}
