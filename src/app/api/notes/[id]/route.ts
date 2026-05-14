import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const note = await prisma.note.findUnique({
      where: { id: params.id },
      include: { project: true, tags: true },
    });
    if (!note) return NextResponse.json({ error: "No encontrada" }, { status: 404 });
    return NextResponse.json(note);
  } catch {
    return NextResponse.json({ error: "Error al obtener nota" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const body = await req.json();
    const { title, content, projectId, tagIds } = body;

    const note = await prisma.note.update({
      where: { id: params.id },
      data: {
        ...(title !== undefined && { title: title.trim() }),
        ...(content !== undefined && { content }),
        ...("projectId" in body && { projectId: projectId ?? null }),
        ...(tagIds !== undefined && {
          tags: { set: tagIds.map((id: string) => ({ id })) },
        }),
      },
      include: { project: true, tags: true },
    });

    return NextResponse.json(note);
  } catch {
    return NextResponse.json({ error: "Error al actualizar nota" }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    await prisma.note.delete({ where: { id: params.id } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Error al eliminar nota" }, { status: 500 });
  }
}
