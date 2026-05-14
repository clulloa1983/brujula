import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function PATCH(req: NextRequest, { params }: RouteParams) {
  const { id } = await params;
  const body = await req.json();

  const existing = await prisma.calendarEvent.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Evento no encontrado" }, { status: 404 });
  }

  if (existing.source !== "LOCAL") {
    return NextResponse.json(
      { error: "Solo se pueden editar eventos locales" },
      { status: 403 },
    );
  }

  const { title, start, end, allDay, projectId, color } = body as {
    title?: string;
    start?: string;
    end?: string;
    allDay?: boolean;
    projectId?: string | null;
    color?: string | null;
  };

  const event = await prisma.calendarEvent.update({
    where: { id },
    data: {
      ...(title !== undefined && { title }),
      ...(start !== undefined && { start: new Date(start) }),
      ...(end !== undefined && { end: new Date(end) }),
      ...(allDay !== undefined && { allDay }),
      ...(projectId !== undefined && { projectId }),
      ...(color !== undefined && { color }),
    },
  });

  return NextResponse.json(event);
}

export async function DELETE(_req: NextRequest, { params }: RouteParams) {
  const { id } = await params;

  const existing = await prisma.calendarEvent.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Evento no encontrado" }, { status: 404 });
  }

  if (existing.source !== "LOCAL") {
    return NextResponse.json(
      { error: "Solo se pueden eliminar eventos locales" },
      { status: 403 },
    );
  }

  await prisma.calendarEvent.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
