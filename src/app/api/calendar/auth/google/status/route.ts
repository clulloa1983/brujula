import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// GET /api/calendar/auth/google/status — retorna si Google Calendar está conectado
export async function GET() {
  const token = await prisma.calendarToken.findUnique({
    where: { provider: "google" },
    select: { id: true, updatedAt: true },
  });
  return NextResponse.json({ connected: token !== null, updatedAt: token?.updatedAt ?? null });
}

// DELETE /api/calendar/auth/google/status — desconectar (borra el token)
export async function DELETE() {
  await prisma.calendarToken.deleteMany({ where: { provider: "google" } });
  await prisma.calendarEvent.deleteMany({ where: { source: "GOOGLE" } });
  return NextResponse.json({ success: true });
}
