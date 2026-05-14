import { google } from "googleapis";
import { prisma } from "@/lib/prisma";
import type { CalendarEvent } from "@prisma/client";

const PROVIDER = "google";

export function getOAuth2Client() {
  return new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_REDIRECT_URI
  );
}

// URL para iniciar el flujo OAuth
export function getAuthUrl(): string {
  const client = getOAuth2Client();
  return client.generateAuthUrl({
    access_type: "offline",
    scope: ["https://www.googleapis.com/auth/calendar.readonly"],
    prompt: "consent",
  });
}

// Intercambia el código por tokens y los persiste en DB
export async function exchangeCodeForTokens(code: string) {
  const client = getOAuth2Client();
  const { tokens } = await client.getToken(code);

  if (!tokens.access_token || !tokens.refresh_token || !tokens.expiry_date) {
    throw new Error("Tokens incompletos recibidos de Google");
  }

  await prisma.calendarToken.upsert({
    where: { provider: PROVIDER },
    create: {
      provider: PROVIDER,
      accessToken: tokens.access_token,
      refreshToken: tokens.refresh_token,
      expiresAt: new Date(tokens.expiry_date),
    },
    update: {
      accessToken: tokens.access_token,
      refreshToken: tokens.refresh_token,
      expiresAt: new Date(tokens.expiry_date),
    },
  });
}

// Retorna un cliente OAuth2 autenticado y con tokens actualizados
async function getAuthenticatedClient() {
  const stored = await prisma.calendarToken.findUnique({
    where: { provider: PROVIDER },
  });
  if (!stored) throw new Error("No hay token de Google Calendar guardado");

  const client = getOAuth2Client();
  client.setCredentials({
    access_token: stored.accessToken,
    refresh_token: stored.refreshToken,
    expiry_date: stored.expiresAt.getTime(),
  });

  // Refrescar si expira en menos de 5 minutos
  const expiresIn = stored.expiresAt.getTime() - Date.now();
  if (expiresIn < 5 * 60 * 1000) {
    const { credentials } = await client.refreshAccessToken();
    if (credentials.access_token && credentials.expiry_date) {
      await prisma.calendarToken.update({
        where: { provider: PROVIDER },
        data: {
          accessToken: credentials.access_token,
          expiresAt: new Date(credentials.expiry_date),
        },
      });
      client.setCredentials(credentials);
    }
  }

  return client;
}

// Verifica si Google Calendar está conectado
export async function isGoogleConnected(): Promise<boolean> {
  const token = await prisma.calendarToken.findUnique({
    where: { provider: PROVIDER },
  });
  return token !== null;
}

// Sincroniza eventos de Google Calendar al DB (próximos 30 días + 7 días pasados)
export async function syncGoogleEvents(): Promise<number> {
  const auth = await getAuthenticatedClient();
  const calendar = google.calendar({ version: "v3", auth });

  const timeMin = new Date();
  timeMin.setDate(timeMin.getDate() - 7);

  const timeMax = new Date();
  timeMax.setDate(timeMax.getDate() + 30);

  const res = await calendar.events.list({
    calendarId: "primary",
    timeMin: timeMin.toISOString(),
    timeMax: timeMax.toISOString(),
    maxResults: 250,
    singleEvents: true,
    orderBy: "startTime",
  });

  const items = res.data.items ?? [];
  let synced = 0;

  for (const item of items) {
    if (!item.id || !item.summary) continue;

    const startRaw = item.start?.dateTime ?? item.start?.date;
    const endRaw = item.end?.dateTime ?? item.end?.date;
    if (!startRaw || !endRaw) continue;

    const start = new Date(startRaw);
    const end = new Date(endRaw);
    const allDay = !item.start?.dateTime;

    await prisma.calendarEvent.upsert({
      where: { externalId: item.id },
      create: {
        title: item.summary,
        start,
        end,
        allDay,
        source: "GOOGLE",
        externalId: item.id,
        color: item.colorId ? googleColorMap[item.colorId] : "#22c55e",
      },
      update: {
        title: item.summary,
        start,
        end,
        allDay,
        color: item.colorId ? googleColorMap[item.colorId] : "#22c55e",
      },
    });
    synced++;
  }

  return synced;
}

// Mapa de colorId de Google a hex (colores de la API de Google Calendar)
const googleColorMap: Record<string, string> = {
  "1": "#a4bdfc",  // Lavanda
  "2": "#7ae7bf",  // Salvia
  "3": "#dbadff",  // Uva
  "4": "#ff887c",  // Flamingo
  "5": "#fbd75b",  // Plátano
  "6": "#ffb878",  // Mandarina
  "7": "#46d6db",  // Pavo real
  "8": "#e1e1e1",  // Grafito
  "9": "#5484ed",  // Arándano
  "10": "#51b749", // Albahaca
  "11": "#dc2127", // Tomate
};
