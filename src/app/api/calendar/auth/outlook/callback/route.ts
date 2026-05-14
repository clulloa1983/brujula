import { NextRequest, NextResponse } from "next/server";
import { exchangeOutlookCode, syncOutlookEvents } from "@/lib/calendar-outlook";

export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get("code");
  const error = req.nextUrl.searchParams.get("error");

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  if (error || !code) {
    return NextResponse.redirect(`${appUrl}/settings?outlook=error`);
  }

  try {
    await exchangeOutlookCode(code);
    syncOutlookEvents().catch(console.error);
    return NextResponse.redirect(`${appUrl}/settings?outlook=connected`);
  } catch (err) {
    console.error("Error en callback OAuth Outlook:", err);
    return NextResponse.redirect(`${appUrl}/settings?outlook=error`);
  }
}
