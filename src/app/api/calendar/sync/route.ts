import { NextResponse } from "next/server";
import { syncGoogleEvents, isGoogleConnected } from "@/lib/calendar-google";
import { syncOutlookEvents, isOutlookConnected } from "@/lib/calendar-outlook";

export async function POST() {
  const results: { google?: number; outlook?: number; errors: string[] } = { errors: [] };

  const [googleOk, outlookOk] = await Promise.all([
    isGoogleConnected(),
    isOutlookConnected(),
  ]);

  if (!googleOk && !outlookOk) {
    return NextResponse.json({ error: "Ningún calendario conectado" }, { status: 400 });
  }

  const tasks: Promise<void>[] = [];

  if (googleOk) {
    tasks.push(
      syncGoogleEvents()
        .then((count) => { results.google = count; })
        .catch((err) => { results.errors.push(`Google: ${err.message}`); })
    );
  }

  if (outlookOk) {
    tasks.push(
      syncOutlookEvents()
        .then((count) => { results.outlook = count; })
        .catch((err) => { results.errors.push(`Outlook: ${err.message}`); })
    );
  }

  await Promise.all(tasks);

  const totalSynced = (results.google ?? 0) + (results.outlook ?? 0);

  if (results.errors.length > 0) {
    console.error("Errores de sincronización:", results.errors);
  }

  return NextResponse.json({
    synced: totalSynced,
    google: results.google ?? null,
    outlook: results.outlook ?? null,
    errors: results.errors.length > 0 ? results.errors : undefined,
  });
}
