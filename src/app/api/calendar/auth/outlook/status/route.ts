import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const token = await prisma.calendarToken.findUnique({
    where: { provider: "outlook" },
    select: { id: true, updatedAt: true },
  });
  return NextResponse.json({ connected: token !== null, updatedAt: token?.updatedAt ?? null });
}

export async function DELETE() {
  await prisma.calendarToken.deleteMany({ where: { provider: "outlook" } });
  await prisma.calendarEvent.deleteMany({ where: { source: "OUTLOOK" } });
  return NextResponse.json({ success: true });
}
