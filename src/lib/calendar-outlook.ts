import { prisma } from "@/lib/prisma";

const PROVIDER = "outlook";
const TENANT_ID = () => process.env.AZURE_AD_TENANT_ID ?? "common";
const AUTH_BASE = () => `https://login.microsoftonline.com/${TENANT_ID()}/oauth2/v2.0`;
const GRAPH_BASE = "https://graph.microsoft.com/v1.0";

export function getOutlookAuthUrl(): string {
  const params = new URLSearchParams({
    client_id: process.env.AZURE_AD_CLIENT_ID!,
    response_type: "code",
    redirect_uri: process.env.AZURE_AD_REDIRECT_URI!,
    response_mode: "query",
    scope: "offline_access Calendars.Read",
    prompt: "consent",
  });
  return `${AUTH_BASE()}/authorize?${params}`;
}

export async function exchangeOutlookCode(code: string) {
  const res = await fetch(`${AUTH_BASE()}/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: process.env.AZURE_AD_CLIENT_ID!,
      client_secret: process.env.AZURE_AD_CLIENT_SECRET!,
      code,
      redirect_uri: process.env.AZURE_AD_REDIRECT_URI!,
      grant_type: "authorization_code",
      scope: "offline_access Calendars.Read",
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Error intercambiando código Outlook: ${err}`);
  }

  const data = await res.json();

  await prisma.calendarToken.upsert({
    where: { provider: PROVIDER },
    create: {
      provider: PROVIDER,
      accessToken: data.access_token,
      refreshToken: data.refresh_token,
      expiresAt: new Date(Date.now() + data.expires_in * 1000),
    },
    update: {
      accessToken: data.access_token,
      refreshToken: data.refresh_token,
      expiresAt: new Date(Date.now() + data.expires_in * 1000),
    },
  });
}

async function getAccessToken(): Promise<string> {
  const stored = await prisma.calendarToken.findUnique({
    where: { provider: PROVIDER },
  });
  if (!stored) throw new Error("No hay token de Outlook guardado");

  const expiresIn = stored.expiresAt.getTime() - Date.now();
  if (expiresIn > 5 * 60 * 1000) {
    return stored.accessToken;
  }

  // Refrescar token
  const res = await fetch(`${AUTH_BASE()}/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: process.env.AZURE_AD_CLIENT_ID!,
      client_secret: process.env.AZURE_AD_CLIENT_SECRET!,
      refresh_token: stored.refreshToken,
      grant_type: "refresh_token",
      scope: "offline_access Calendars.Read",
    }),
  });

  if (!res.ok) throw new Error("Error refrescando token de Outlook");

  const data = await res.json();

  await prisma.calendarToken.update({
    where: { provider: PROVIDER },
    data: {
      accessToken: data.access_token,
      refreshToken: data.refresh_token ?? stored.refreshToken,
      expiresAt: new Date(Date.now() + data.expires_in * 1000),
    },
  });

  return data.access_token;
}

export async function isOutlookConnected(): Promise<boolean> {
  const token = await prisma.calendarToken.findUnique({
    where: { provider: PROVIDER },
  });
  return token !== null;
}

interface GraphEvent {
  id: string;
  subject: string;
  isAllDay: boolean;
  start: { dateTime: string; timeZone: string };
  end: { dateTime: string; timeZone: string };
  categories?: string[];
}

export async function syncOutlookEvents(): Promise<number> {
  const accessToken = await getAccessToken();

  const timeMin = new Date();
  timeMin.setDate(timeMin.getDate() - 7);

  const timeMax = new Date();
  timeMax.setDate(timeMax.getDate() + 30);

  const params = new URLSearchParams({
    startDateTime: timeMin.toISOString(),
    endDateTime: timeMax.toISOString(),
    $top: "250",
    $orderby: "start/dateTime",
    $select: "id,subject,isAllDay,start,end,categories",
  });

  const res = await fetch(
    `${GRAPH_BASE}/me/calendarView?${params}`,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Prefer: 'outlook.timezone="UTC"',
      },
    }
  );

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Error obteniendo eventos de Outlook: ${err}`);
  }

  const data = await res.json();
  const items: GraphEvent[] = data.value ?? [];
  let synced = 0;

  for (const item of items) {
    if (!item.id || !item.subject) continue;

    const start = new Date(item.start.dateTime + "Z");
    const end = new Date(item.end.dateTime + "Z");

    const externalId = `outlook_${item.id}`;

    await prisma.calendarEvent.upsert({
      where: { externalId },
      create: {
        title: item.subject,
        start,
        end,
        allDay: item.isAllDay,
        source: "OUTLOOK",
        externalId,
        color: outlookCategoryColor(item.categories),
      },
      update: {
        title: item.subject,
        start,
        end,
        allDay: item.isAllDay,
        color: outlookCategoryColor(item.categories),
      },
    });
    synced++;
  }

  return synced;
}

function outlookCategoryColor(categories?: string[]): string {
  if (!categories || categories.length === 0) return "#3b82f6";
  const cat = categories[0].toLowerCase();
  return categoryColorMap[cat] ?? "#3b82f6";
}

const categoryColorMap: Record<string, string> = {
  red: "#ef4444",
  orange: "#f97316",
  yellow: "#eab308",
  green: "#22c55e",
  blue: "#3b82f6",
  purple: "#8b5cf6",
};
