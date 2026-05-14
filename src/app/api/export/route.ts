import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const [projects, sections, tasks, tags, notes, filters, events] = await Promise.all([
      prisma.project.findMany({ orderBy: { sortOrder: "asc" } }),
      prisma.section.findMany({ orderBy: { sortOrder: "asc" } }),
      prisma.task.findMany({
        include: { tags: { select: { id: true, name: true } } },
        orderBy: { sortOrder: "asc" },
      }),
      prisma.tag.findMany(),
      prisma.note.findMany({
        include: { tags: { select: { id: true, name: true } } },
      }),
      prisma.filter.findMany({ orderBy: { sortOrder: "asc" } }),
      prisma.calendarEvent.findMany({
        where: { source: "LOCAL" },
        orderBy: { start: "asc" },
      }),
    ]);

    const backup = {
      version: "1.0",
      exportedAt: new Date().toISOString(),
      data: {
        projects,
        sections,
        tasks,
        tags,
        notes,
        filters,
        calendarEvents: events,
      },
    };

    return new NextResponse(JSON.stringify(backup, null, 2), {
      headers: {
        "Content-Type": "application/json",
        "Content-Disposition": `attachment; filename="brujula-backup-${new Date().toISOString().split("T")[0]}.json"`,
      },
    });
  } catch {
    return NextResponse.json({ error: "Error al exportar datos" }, { status: 500 });
  }
}
