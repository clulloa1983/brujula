import { NextResponse } from "next/server";
import { getAuthUrl } from "@/lib/calendar-google";

// GET /api/calendar/auth/google — inicia el flujo OAuth redirigiendo a Google
export async function GET() {
  const url = getAuthUrl();
  return NextResponse.redirect(url);
}
