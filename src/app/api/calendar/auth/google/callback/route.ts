import { NextRequest, NextResponse } from "next/server";
import { exchangeCodeForTokens } from "@/lib/calendar-google";
import { syncGoogleEvents } from "@/lib/calendar-google";

// GET /api/calendar/auth/google/callback — recibe el código OAuth y guarda tokens
export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get("code");
  const error = req.nextUrl.searchParams.get("error");

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  if (error || !code) {
    return NextResponse.redirect(`${appUrl}/settings?calendar=error`);
  }

  try {
    await exchangeCodeForTokens(code);
    // Sincronización inicial en background
    syncGoogleEvents().catch(console.error);
    return NextResponse.redirect(`${appUrl}/settings?calendar=connected`);
  } catch (err) {
    console.error("Error en callback OAuth Google:", err);
    return NextResponse.redirect(`${appUrl}/settings?calendar=error`);
  }
}
