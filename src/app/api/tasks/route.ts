import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { Priority, TaskStatus } from "@prisma/client";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const projectId = searchParams.get("projectId");
  const status = searchParams.get("status") as TaskStatus | null;
  const today = searchParams.get("today");
  const upcoming = searchParams.get("upcoming");

  try {
    const where: Record<string, unknown> = {};

    if (projectId === "inbox") {
      where.projectId = null;
    } else if (projectId) {
      where.projectId = projectId;
    }

    if (status) {
      where.status = status;
    } else {
      // Por defecto excluir completadas
      where.status = { not: TaskStatus.DONE };
    }

    if (today === "true") {
      const start = new Date();
      start.setHours(0, 0, 0, 0);
      const end = new Date();
      end.setHours(23, 59, 59, 999);
      where.scheduledAt = { gte: start, lte: end };
    }

    if (upcoming === "true") {
      const start = new Date();
      start.setHours(0, 0, 0, 0);
      const end = new Date();
      end.setDate(end.getDate() + 7);
      end.setHours(23, 59, 59, 999);
      where.scheduledAt = { gte: start, lte: end };
    }

    const tasks = await prisma.task.findMany({
      where,
      include: { project: true, section: true, tags: true },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    });

    return NextResponse.json(tasks);
  } catch {
    return NextResponse.json({ error: "Error al obtener tareas" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { title, description, priority, scheduledAt, dueDate, projectId, sectionId, tagIds } = body;

    if (!title?.trim()) {
      return NextResponse.json({ error: "El título es obligatorio" }, { status: 400 });
    }

    // Calcular sortOrder: último + 1
    const last = await prisma.task.findFirst({
      where: { projectId: projectId ?? null },
      orderBy: { sortOrder: "desc" },
      select: { sortOrder: true },
    });

    const task = await prisma.task.create({
      data: {
        title: title.trim(),
        description: description?.trim() || null,
        priority: (priority as Priority) ?? Priority.P4,
        scheduledAt: scheduledAt ? new Date(scheduledAt) : null,
        dueDate: dueDate ? new Date(dueDate) : null,
        projectId: projectId ?? null,
        sectionId: sectionId ?? null,
        sortOrder: (last?.sortOrder ?? -1) + 1,
        ...(tagIds?.length && {
          tags: { connect: tagIds.map((id: string) => ({ id })) },
        }),
      },
      include: { project: true, section: true, tags: true },
    });

    return NextResponse.json(task, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Error al crear tarea" }, { status: 500 });
  }
}
