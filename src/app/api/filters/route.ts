import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";

// GET /api/filters — lista todos los filtros guardados
export async function GET() {
  try {
    const filters = await prisma.filter.findMany({
      orderBy: { sortOrder: "asc" },
    });
    return NextResponse.json(filters);
  } catch {
    return NextResponse.json({ error: "Error al obtener filtros" }, { status: 500 });
  }
}

// POST /api/filters — crea un filtro nuevo
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, icon, color, query } = body as {
      name?: string;
      icon?: string | null;
      color?: string | null;
      query?: Record<string, unknown>;
    };

    if (!name?.trim()) {
      return NextResponse.json({ error: "El nombre es obligatorio" }, { status: 400 });
    }

    if (!query || typeof query !== "object") {
      return NextResponse.json({ error: "El query es obligatorio" }, { status: 400 });
    }

    // Calcular sortOrder
    const last = await prisma.filter.findFirst({
      orderBy: { sortOrder: "desc" },
      select: { sortOrder: true },
    });

    const filter = await prisma.filter.create({
      data: {
        name: name.trim(),
        icon: icon ?? null,
        color: color ?? null,
        query: query as Prisma.InputJsonValue,
        sortOrder: (last?.sortOrder ?? -1) + 1,
      },
    });

    return NextResponse.json(filter, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Error al crear filtro" }, { status: 500 });
  }
}
