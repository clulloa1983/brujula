import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { Priority, TaskStatus } from "@prisma/client";

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const body = await req.json();
    const { title, description, priority, status, scheduledAt, dueDate, reminderAt, projectId, sectionId, sortOrder, tagIds } = body;

    const data: Record<string, unknown> = {};

    if (title !== undefined) data.title = title.trim();
    if (description !== undefined) data.description = description?.trim() || null;
    if (priority !== undefined) data.priority = priority as Priority;
    if (status !== undefined) {
      data.status = status as TaskStatus;
      // Registrar completedAt al marcar como DONE
      if (status === TaskStatus.DONE) {
        data.completedAt = new Date();
      } else {
        data.completedAt = null;
      }
    }
    if (scheduledAt !== undefined) data.scheduledAt = scheduledAt ? new Date(scheduledAt) : null;
    if (dueDate !== undefined) data.dueDate = dueDate ? new Date(dueDate) : null;
    if (reminderAt !== undefined) data.reminderAt = reminderAt ? new Date(reminderAt) : null;
    if (projectId !== undefined) data.projectId = projectId ?? null;
    if (sectionId !== undefined) data.sectionId = sectionId ?? null;
    if (sortOrder !== undefined) data.sortOrder = sortOrder;

    const task = await prisma.task.update({
      where: { id: params.id },
      data: {
        ...data,
        ...(tagIds !== undefined && {
          tags: { set: tagIds.map((id: string) => ({ id })) },
        }),
      },
      include: { project: true, section: true, tags: true },
    });

    return NextResponse.json(task);
  } catch {
    return NextResponse.json({ error: "Error al actualizar tarea" }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    await prisma.task.delete({ where: { id: params.id } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Error al eliminar tarea" }, { status: 500 });
  }
}
