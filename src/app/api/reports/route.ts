import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { TaskStatus } from "@prisma/client";

export async function GET() {
  try {
    const now = new Date();

    const completedTasks = await prisma.task.findMany({
      where: { status: TaskStatus.DONE, completedAt: { not: null } },
      select: {
        id: true,
        completedAt: true,
        priority: true,
        projectId: true,
        project: { select: { id: true, name: true, color: true } },
      },
      orderBy: { completedAt: "desc" },
    });

    // --- Tareas por semana (últimas 8 semanas) ---
    const weeklyData: { label: string; count: number; start: Date }[] = [];
    for (let i = 7; i >= 0; i--) {
      const weekStart = new Date(now);
      weekStart.setDate(weekStart.getDate() - weekStart.getDay() - i * 7);
      weekStart.setHours(0, 0, 0, 0);
      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekEnd.getDate() + 6);
      weekEnd.setHours(23, 59, 59, 999);

      const count = completedTasks.filter((t) => {
        const d = t.completedAt!;
        return d >= weekStart && d <= weekEnd;
      }).length;

      const label = `${weekStart.getDate()}/${weekStart.getMonth() + 1}`;
      weeklyData.push({ label, count, start: weekStart });
    }

    // --- Tareas por mes (últimos 6 meses) ---
    const monthlyData: { label: string; count: number }[] = [];
    const monthNames = [
      "Ene", "Feb", "Mar", "Abr", "May", "Jun",
      "Jul", "Ago", "Sep", "Oct", "Nov", "Dic",
    ];
    for (let i = 5; i >= 0; i--) {
      const monthStart = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthEnd = new Date(now.getFullYear(), now.getMonth() - i + 1, 0, 23, 59, 59, 999);

      const count = completedTasks.filter((t) => {
        const d = t.completedAt!;
        return d >= monthStart && d <= monthEnd;
      }).length;

      monthlyData.push({ label: monthNames[monthStart.getMonth()], count });
    }

    // --- Racha de productividad ---
    let streak = 0;
    let bestStreak = 0;
    let currentStreak = 0;

    const completionDays = new Set<string>();
    for (const t of completedTasks) {
      const d = t.completedAt!;
      const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
      completionDays.add(key);
    }

    // Calcular racha actual (desde hoy hacia atrás)
    const checkDate = new Date(now);
    checkDate.setHours(0, 0, 0, 0);
    // Si hoy no tiene tareas completadas, empezar desde ayer
    const todayKey = `${checkDate.getFullYear()}-${checkDate.getMonth()}-${checkDate.getDate()}`;
    if (!completionDays.has(todayKey)) {
      checkDate.setDate(checkDate.getDate() - 1);
    }
    while (true) {
      const key = `${checkDate.getFullYear()}-${checkDate.getMonth()}-${checkDate.getDate()}`;
      if (completionDays.has(key)) {
        streak++;
        checkDate.setDate(checkDate.getDate() - 1);
      } else {
        break;
      }
    }

    // Calcular mejor racha histórica
    if (completionDays.size > 0) {
      const sortedDays = Array.from(completionDays)
        .map((k) => {
          const [y, m, d] = k.split("-").map(Number);
          return new Date(y, m, d);
        })
        .sort((a, b) => a.getTime() - b.getTime());

      currentStreak = 1;
      for (let i = 1; i < sortedDays.length; i++) {
        const diff = (sortedDays[i].getTime() - sortedDays[i - 1].getTime()) / (1000 * 60 * 60 * 24);
        if (Math.round(diff) === 1) {
          currentStreak++;
        } else {
          bestStreak = Math.max(bestStreak, currentStreak);
          currentStreak = 1;
        }
      }
      bestStreak = Math.max(bestStreak, currentStreak);
    }

    // --- Desglose por proyecto ---
    const projectMap = new Map<string, { name: string; color: string; count: number }>();
    let inboxCount = 0;
    for (const t of completedTasks) {
      if (t.projectId && t.project) {
        const existing = projectMap.get(t.projectId);
        if (existing) {
          existing.count++;
        } else {
          projectMap.set(t.projectId, {
            name: t.project.name,
            color: t.project.color,
            count: 1,
          });
        }
      } else {
        inboxCount++;
      }
    }
    const projectBreakdown = [
      ...(inboxCount > 0 ? [{ name: "Bandeja de entrada", color: "#9ca3af", count: inboxCount }] : []),
      ...Array.from(projectMap.values()),
    ].sort((a, b) => b.count - a.count);

    // --- Desglose por prioridad ---
    const priorityBreakdown = { P1: 0, P2: 0, P3: 0, P4: 0 };
    for (const t of completedTasks) {
      priorityBreakdown[t.priority]++;
    }

    // --- Resumen ---
    const todayStart = new Date(now);
    todayStart.setHours(0, 0, 0, 0);
    const weekStart = new Date(now);
    weekStart.setDate(weekStart.getDate() - weekStart.getDay());
    weekStart.setHours(0, 0, 0, 0);

    const completedToday = completedTasks.filter((t) => t.completedAt! >= todayStart).length;
    const completedThisWeek = completedTasks.filter((t) => t.completedAt! >= weekStart).length;

    return NextResponse.json({
      summary: {
        total: completedTasks.length,
        today: completedToday,
        thisWeek: completedThisWeek,
        streak,
        bestStreak: Math.max(bestStreak, streak),
      },
      weeklyData,
      monthlyData,
      projectBreakdown,
      priorityBreakdown,
    });
  } catch {
    return NextResponse.json({ error: "Error al obtener reportes" }, { status: 500 });
  }
}
