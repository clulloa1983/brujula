import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const search = searchParams.get("search");
  const projectId = searchParams.get("projectId");
  const tagId = searchParams.get("tagId");

  try {
    const where: Record<string, unknown> = {};

    if (search) {
      where.OR = [
        { title: { contains: search, mode: "insensitive" } },
        { content: { contains: search, mode: "insensitive" } },
      ];
    }

    if (projectId === "none") {
      where.projectId = null;
    } else if (projectId) {
      where.projectId = projectId;
    }

    if (tagId) {
      where.tags = { some: { id: tagId } };
    }

    const notes = await prisma.note.findMany({
      where,
      include: { project: true, tags: true },
      orderBy: { updatedAt: "desc" },
    });

    return NextResponse.json(notes);
  } catch {
    return NextResponse.json({ error: "Error al obtener notas" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { title, content, projectId, tagIds } = body;

    if (!title?.trim()) {
      return NextResponse.json({ error: "El título es obligatorio" }, { status: 400 });
    }

    const note = await prisma.note.create({
      data: {
        title: title.trim(),
        content: content ?? "",
        projectId: projectId ?? null,
        ...(tagIds?.length && {
          tags: { connect: tagIds.map((id: string) => ({ id })) },
        }),
      },
      include: { project: true, tags: true },
    });

    return NextResponse.json(note, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Error al crear nota" }, { status: 500 });
  }
}
