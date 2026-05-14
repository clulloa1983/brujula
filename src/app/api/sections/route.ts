import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const projectId = searchParams.get("projectId");

  if (!projectId) return NextResponse.json({ error: "projectId requerido" }, { status: 400 });

  const sections = await prisma.section.findMany({
    where: { projectId },
    orderBy: { sortOrder: "asc" },
  });

  return NextResponse.json(sections);
}

export async function POST(req: Request) {
  const body = await req.json();
  const { name, projectId } = body;

  if (!projectId || !name) {
    return NextResponse.json({ error: "name y projectId requeridos" }, { status: 400 });
  }

  const count = await prisma.section.count({ where: { projectId } });

  const section = await prisma.section.create({
    data: { name, projectId, sortOrder: count },
  });

  return NextResponse.json(section, { status: 201 });
}
