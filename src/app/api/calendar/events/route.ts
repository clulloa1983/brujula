import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const from = req.nextUrl.searchParams.get("from");
  const to = req.nextUrl.searchParams.get("to");
  const source = req.nextUrl.searchParams.get("source");

  const where: Record<string, unknown> = {};

  if (from || to) {
    where.start = {
      ...(from ? { gte: new Date(from) } : {}),
      ...(to ? { lte: new Date(to) } : {}),
    };
  }

  if (source) {
    where.source = source;
  }

  const events = await prisma.calendarEvent.findMany({
    where,
    orderBy: { start: "asc" },
  });

  return NextResponse.json(events);
}

export async function POST(req: NextRequest) {
  const body = await req.json();

  const { title, start, end, allDay, projectId, color } = body as {
    title?: string;
    start?: string;
    end?: string;
    allDay?: boolean;
    projectId?: string | null;
    color?: string | null;
  };

  if (!title || !start || !end) {
    return NextResponse.json(
      { error: "title, start y end son requeridos" },
      { status: 400 },
    );
  }

  const event = await prisma.calendarEvent.create({
    data: {
      title,
      start: new Date(start),
      end: new Date(end),
      allDay: allDay ?? false,
      source: "LOCAL",
      projectId: projectId ?? null,
      color: color ?? null,
    },
  });

  return NextResponse.json(event, { status: 201 });
}
