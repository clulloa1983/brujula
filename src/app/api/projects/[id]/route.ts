import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const project = await prisma.project.findUnique({
    where: { id: params.id },
    include: {
      children: {
        include: {
          _count: { select: { tasks: { where: { status: { not: "DONE" } } } } },
        },
        orderBy: { sortOrder: "asc" },
      },
      sections: { orderBy: { sortOrder: "asc" } },
      _count: { select: { tasks: { where: { status: { not: "DONE" } } } } },
    },
  });

  if (!project) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(project);
}

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const body = await req.json();
  const { name, color, type, parentId, isFavorite, defaultView, sortOrder } = body;

  const project = await prisma.project.update({
    where: { id: params.id },
    data: {
      ...(name !== undefined && { name }),
      ...(color !== undefined && { color }),
      ...(type !== undefined && { type }),
      ...(parentId !== undefined && { parentId }),
      ...(isFavorite !== undefined && { isFavorite }),
      ...(defaultView !== undefined && { defaultView }),
      ...(sortOrder !== undefined && { sortOrder }),
    },
    include: {
      children: {
        include: {
          _count: { select: { tasks: { where: { status: { not: "DONE" } } } } },
        },
      },
      _count: { select: { tasks: { where: { status: { not: "DONE" } } } } },
    },
  });

  return NextResponse.json(project);
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  await prisma.project.delete({ where: { id: params.id } });
  return new NextResponse(null, { status: 204 });
}
