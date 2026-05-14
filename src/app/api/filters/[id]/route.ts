import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";

interface RouteParams {
  params: Promise<{ id: string }>;
}

// GET /api/filters/:id — obtener un filtro por ID
export async function GET(_req: NextRequest, { params }: RouteParams) {
  const { id } = await params;
  try {
    const filter = await prisma.filter.findUnique({ where: { id } });
    if (!filter) {
      return NextResponse.json({ error: "Filtro no encontrado" }, { status: 404 });
    }
    return NextResponse.json(filter);
  } catch {
    return NextResponse.json({ error: "Error al obtener filtro" }, { status: 500 });
  }
}

// PATCH /api/filters/:id — actualizar un filtro
export async function PATCH(req: NextRequest, { params }: RouteParams) {
  const { id } = await params;
  try {
    const body = await req.json();
    const { name, icon, color, query } = body as {
      name?: string;
      icon?: string | null;
      color?: string | null;
      query?: Record<string, unknown>;
    };

    const filter = await prisma.filter.update({
      where: { id },
      data: {
        ...(name !== undefined && { name: name.trim() }),
        ...(icon !== undefined && { icon }),
        ...(color !== undefined && { color }),
        ...(query !== undefined && { query: query as Prisma.InputJsonValue }),
      },
    });

    return NextResponse.json(filter);
  } catch {
    return NextResponse.json({ error: "Error al actualizar filtro" }, { status: 500 });
  }
}

// DELETE /api/filters/:id — eliminar un filtro
export async function DELETE(_req: NextRequest, { params }: RouteParams) {
  const { id } = await params;
  try {
    await prisma.filter.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Error al eliminar filtro" }, { status: 500 });
  }
}
