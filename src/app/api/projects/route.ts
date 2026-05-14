import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const projects = await prisma.project.findMany({
    where: { parentId: null },
    include: {
      children: {
        include: {
          _count: { select: { tasks: { where: { status: { not: "DONE" } } } } },
        },
        orderBy: { sortOrder: "asc" },
      },
      _count: { select: { tasks: { where: { status: { not: "DONE" } } } } },
    },
    orderBy: [{ isFavorite: "desc" }, { sortOrder: "asc" }],
  });
  return NextResponse.json(projects);
}

export async function POST(req: Request) {
  const body = await req.json();
  const { name, color, type, parentId, isFavorite, defaultView } = body;

  const count = await prisma.project.count({ where: { parentId: parentId ?? null } });

  const project = await prisma.project.create({
    data: {
      name,
      color: color ?? "#808080",
      type: type ?? "CUSTOM",
      parentId: parentId ?? null,
      isFavorite: isFavorite ?? false,
      defaultView: defaultView ?? "LIST",
      sortOrder: count,
    },
    include: {
      children: true,
      _count: { select: { tasks: { where: { status: { not: "DONE" } } } } },
    },
  });

  return NextResponse.json(project, { status: 201 });
}
