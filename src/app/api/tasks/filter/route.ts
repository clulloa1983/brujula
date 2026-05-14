import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";

// POST /api/tasks/filter — busca tareas según un query de filtro
// Body: { priority?: string[], tags?: string[], project?: string, status?: string[], search?: string }
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { priority, tags, project, status, search } = body as {
      priority?: string[];
      tags?: string[];
      project?: string;
      status?: string[];
      search?: string;
    };

    const where: Prisma.TaskWhereInput = {};

    // Filtrar por prioridad
    if (priority && priority.length > 0) {
      where.priority = { in: priority as Prisma.EnumPriorityFilter["in"] };
    }

    // Filtrar por etiquetas (tareas que tengan AL MENOS una de las etiquetas)
    if (tags && tags.length > 0) {
      where.tags = { some: { id: { in: tags } } };
    }

    // Filtrar por proyecto
    if (project) {
      if (project === "inbox") {
        where.projectId = null;
      } else {
        where.projectId = project;
      }
    }

    // Filtrar por estado
    if (status && status.length > 0) {
      where.status = { in: status as Prisma.EnumTaskStatusFilter["in"] };
    } else {
      // Por defecto excluir completadas
      where.status = { not: "DONE" };
    }

    // Búsqueda por texto en título
    if (search?.trim()) {
      where.title = { contains: search.trim(), mode: "insensitive" };
    }

    const tasks = await prisma.task.findMany({
      where,
      include: { project: true, section: true, tags: true },
      orderBy: [{ priority: "asc" }, { createdAt: "desc" }],
    });

    return NextResponse.json(tasks);
  } catch {
    return NextResponse.json({ error: "Error al filtrar tareas" }, { status: 500 });
  }
}
