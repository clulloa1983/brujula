import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const body = await req.json();
  const { name, collapsed, sortOrder } = body;

  const section = await prisma.section.update({
    where: { id: params.id },
    data: {
      ...(name !== undefined && { name }),
      ...(collapsed !== undefined && { collapsed }),
      ...(sortOrder !== undefined && { sortOrder }),
    },
  });

  return NextResponse.json(section);
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  await prisma.section.delete({ where: { id: params.id } });
  return new NextResponse(null, { status: 204 });
}
