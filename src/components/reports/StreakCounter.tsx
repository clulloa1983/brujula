"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Flame, Trophy } from "lucide-react";

interface StreakCounterProps {
  streak: number;
  bestStreak: number;
}

export function StreakCounter({ streak, bestStreak }: StreakCounterProps) {
  const isActive = streak > 0;
  const isNewRecord = streak >= bestStreak && streak > 0;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Racha de productividad</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col items-center gap-4 py-2">
        <div className="relative">
          <div
            className={`flex h-24 w-24 items-center justify-center rounded-full ${
              isActive
                ? "bg-orange-500/10 ring-2 ring-orange-500/30"
                : "bg-muted ring-2 ring-border"
            }`}
          >
            <Flame
              className={`h-10 w-10 ${
                isActive ? "text-orange-500" : "text-muted-foreground/40"
              }`}
            />
          </div>
          {isActive && (
            <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 rounded-full bg-orange-500 px-2.5 py-0.5 text-xs font-bold text-white">
              {streak}
            </div>
          )}
        </div>

        <div className="text-center">
          <p className="text-lg font-bold">
            {streak} {streak === 1 ? "día" : "días"}
          </p>
          <p className="text-xs text-muted-foreground">
            {isActive
              ? "consecutivos completando tareas"
              : "Completa una tarea hoy para iniciar tu racha"}
          </p>
        </div>

        <div className="flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5">
          <Trophy className="h-3.5 w-3.5 text-amber-500" />
          <span className="text-xs text-muted-foreground">
            Mejor racha: <span className="font-semibold text-foreground">{bestStreak} {bestStreak === 1 ? "día" : "días"}</span>
          </span>
          {isNewRecord && (
            <span className="ml-1 text-[10px] font-bold text-amber-500">RÉCORD</span>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
