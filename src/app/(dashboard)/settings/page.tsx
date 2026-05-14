"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Settings, RefreshCw, Unplug, ExternalLink, CheckCircle2, AlertCircle, Download, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { useCalendar } from "@/hooks/useCalendar";
import { cn } from "@/lib/utils";

function GoogleIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={cn("h-5 w-5 shrink-0", className)} aria-hidden="true">
      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
    </svg>
  );
}

function MicrosoftIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 21 21" className={cn("h-5 w-5 shrink-0", className)} aria-hidden="true">
      <rect x="1" y="1" width="9" height="9" fill="#f25022" />
      <rect x="11" y="1" width="9" height="9" fill="#7fba00" />
      <rect x="1" y="11" width="9" height="9" fill="#00a4ef" />
      <rect x="11" y="11" width="9" height="9" fill="#ffb900" />
    </svg>
  );
}

interface CalendarCardProps {
  provider: "google" | "outlook";
  icon: React.ReactNode;
  name: string;
  description: string;
  connected: boolean | null;
  isSyncing: boolean;
  authUrl: string;
  envVars: string[];
  setupSteps: React.ReactNode[];
  accentColor: string;
  onSync: () => void;
  onDisconnect: () => void;
}

function CalendarCard({
  provider, icon, name, description, connected, isSyncing,
  authUrl, envVars, setupSteps, accentColor,
  onSync, onDisconnect,
}: CalendarCardProps) {
  return (
    <div className="rounded-lg border border-border p-5 space-y-4">
      <div className="flex items-center gap-3">
        {icon}
        <div className="flex-1">
          <h3 className="text-sm font-semibold">{name}</h3>
          <p className="text-xs text-muted-foreground">{description}</p>
        </div>
        {connected === true && (
          <span
            className="flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium"
            style={{
              backgroundColor: `${accentColor}15`,
              color: accentColor,
            }}
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            Conectado
          </span>
        )}
        {connected === false && (
          <span className="flex items-center gap-1 rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
            <AlertCircle className="h-3.5 w-3.5" />
            No conectado
          </span>
        )}
      </div>

      {connected === false && (
        <div className="space-y-3">
          <p className="text-xs text-muted-foreground leading-relaxed">
            Para conectar, configura{" "}
            {envVars.map((v, i) => (
              <span key={v}>
                {i > 0 && (i === envVars.length - 1 ? " y " : ", ")}
                <code className="rounded bg-muted px-1 py-0.5 text-xs">{v}</code>
              </span>
            ))}{" "}
            en tu archivo <code className="rounded bg-muted px-1 py-0.5 text-xs">.env</code>.
          </p>
          <a
            href={authUrl}
            className={cn(buttonVariants({ size: "sm" }), "gap-2")}
          >
            {icon}
            Conectar {name}
            <ExternalLink className="h-3.5 w-3.5 opacity-60" />
          </a>
        </div>
      )}

      {connected === true && (
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            className="gap-2"
            onClick={onSync}
            disabled={isSyncing}
          >
            <RefreshCw className={cn("h-4 w-4", isSyncing && "animate-spin")} />
            {isSyncing ? "Sincronizando…" : "Sincronizar ahora"}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="gap-2 text-destructive hover:text-destructive"
            onClick={onDisconnect}
          >
            <Unplug className="h-4 w-4" />
            Desconectar
          </Button>
        </div>
      )}

      {connected === false && (
        <details className="text-xs text-muted-foreground">
          <summary className="cursor-pointer select-none hover:text-foreground transition-colors">
            ¿Cómo obtener las credenciales?
          </summary>
          <ol className="mt-2 space-y-1 pl-4 list-decimal leading-relaxed">
            {setupSteps.map((step, i) => (
              <li key={i}>{step}</li>
            ))}
          </ol>
        </details>
      )}
    </div>
  );
}

function CalendarSettings() {
  const {
    isSyncing, googleConnected, outlookConnected,
    syncEvents, disconnectGoogle, disconnectOutlook,
  } = useCalendar({ autoFetch: false });
  const searchParams = useSearchParams();

  useEffect(() => {
    const gStatus = searchParams.get("calendar");
    const oStatus = searchParams.get("outlook");
    if (gStatus === "connected") toast.success("Google Calendar conectado correctamente");
    if (gStatus === "error") toast.error("Error al conectar Google Calendar");
    if (oStatus === "connected") toast.success("Outlook Calendar conectado correctamente");
    if (oStatus === "error") toast.error("Error al conectar Outlook Calendar");
  }, [searchParams]);

  const handleGoogleSync = async () => {
    await syncEvents();
    toast.success("Eventos sincronizados");
  };

  const handleGoogleDisconnect = async () => {
    await disconnectGoogle();
    toast.success("Google Calendar desconectado");
  };

  const handleOutlookSync = async () => {
    await syncEvents();
    toast.success("Eventos sincronizados");
  };

  const handleOutlookDisconnect = async () => {
    await disconnectOutlook();
    toast.success("Outlook Calendar desconectado");
  };

  return (
    <div className="space-y-4">
      <CalendarCard
        provider="google"
        icon={<GoogleIcon className="h-5 w-5" />}
        name="Google Calendar"
        description="Sincroniza tus eventos de Google Calendar (solo lectura)"
        connected={googleConnected}
        isSyncing={isSyncing}
        authUrl="/api/calendar/auth/google"
        accentColor="#22c55e"
        envVars={["GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET"]}
        setupSteps={[
          <><strong>console.cloud.google.com</strong> — crea un proyecto</>,
          <>Habilita la <strong>Google Calendar API</strong></>,
          <>Crea credenciales OAuth 2.0 de tipo <em>Aplicación web</em></>,
          <>Agrega <code className="bg-muted rounded px-1">http://localhost:3000/api/calendar/auth/google/callback</code> como URI de redirección</>,
          <>Copia Client ID y Client Secret a tu <code className="bg-muted rounded px-1">.env</code></>,
          <>Reinicia el servidor de desarrollo</>,
        ]}
        onSync={handleGoogleSync}
        onDisconnect={handleGoogleDisconnect}
      />

      <CalendarCard
        provider="outlook"
        icon={<MicrosoftIcon className="h-5 w-5" />}
        name="Outlook Calendar"
        description="Sincroniza tus eventos de Outlook / Microsoft 365 (solo lectura)"
        connected={outlookConnected}
        isSyncing={isSyncing}
        authUrl="/api/calendar/auth/outlook"
        accentColor="#3b82f6"
        envVars={["AZURE_AD_CLIENT_ID", "AZURE_AD_CLIENT_SECRET", "AZURE_AD_TENANT_ID"]}
        setupSteps={[
          <><strong>portal.azure.com</strong> — ve a Azure Active Directory &gt; App registrations</>,
          <>Registra una nueva aplicación (tipo <em>Web</em>)</>,
          <>En <strong>API permissions</strong> agrega <code className="bg-muted rounded px-1">Calendars.Read</code> (delegado)</>,
          <>En <strong>Certificates &amp; secrets</strong> crea un Client Secret</>,
          <>Agrega <code className="bg-muted rounded px-1">http://localhost:3000/api/calendar/auth/outlook/callback</code> como redirect URI</>,
          <>Copia Client ID, Client Secret y Tenant ID a tu <code className="bg-muted rounded px-1">.env</code></>,
          <>Reinicia el servidor de desarrollo</>,
        ]}
        onSync={handleOutlookSync}
        onDisconnect={handleOutlookDisconnect}
      />
    </div>
  );
}

function ExportSection() {
  const [isExporting, setIsExporting] = useState(false);

  const handleExport = async () => {
    setIsExporting(true);
    try {
      const res = await fetch("/api/export");
      if (!res.ok) throw new Error();
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `brujula-backup-${new Date().toISOString().split("T")[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast.success("Backup descargado correctamente");
    } catch {
      toast.error("Error al exportar datos");
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="rounded-lg border border-border p-5 space-y-3">
      <div>
        <h3 className="text-sm font-semibold">Exportar datos</h3>
        <p className="text-xs text-muted-foreground mt-0.5">
          Descarga un archivo JSON con todos tus proyectos, tareas, notas, etiquetas, filtros y eventos locales.
        </p>
      </div>
      <Button
        variant="outline"
        size="sm"
        className="gap-2"
        onClick={handleExport}
        disabled={isExporting}
      >
        {isExporting ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Download className="h-4 w-4" />
        )}
        {isExporting ? "Exportando…" : "Descargar backup"}
      </Button>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <div className="flex h-full flex-col">
      <header className="border-b border-border px-6 py-4">
        <div className="flex items-center gap-2">
          <Settings className="h-5 w-5 text-muted-foreground" />
          <h1 className="text-lg font-semibold">Configuración</h1>
        </div>
      </header>

      <div className="flex-1 overflow-auto px-6 py-8">
        <div className="mx-auto max-w-lg space-y-8">
          <section className="space-y-3">
            <div>
              <h2 className="text-sm font-semibold">Calendarios</h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Conecta calendarios externos para ver tus eventos en Hoy, Próximo y Calendario.
              </p>
            </div>
            <CalendarSettings />
          </section>

          <section className="space-y-3">
            <div>
              <h2 className="text-sm font-semibold">Datos</h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Gestiona tus datos de Brújula.
              </p>
            </div>
            <ExportSection />
          </section>
        </div>
      </div>
    </div>
  );
}
