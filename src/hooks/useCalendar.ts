"use client";

import { useEffect, useCallback } from "react";
import { useCalendarStore } from "@/store/calendarStore";
import type { CalendarEvent } from "@prisma/client";

interface UseCalendarOptions {
  from?: Date;
  to?: Date;
  autoFetch?: boolean;
  autoSync?: boolean;
}

export function useCalendar({
  from,
  to,
  autoFetch = true,
  autoSync = false,
}: UseCalendarOptions = {}) {
  const events = useCalendarStore((s) => s.events);
  const isLoading = useCalendarStore((s) => s.isLoading);
  const isSyncing = useCalendarStore((s) => s.isSyncing);
  const googleConnected = useCalendarStore((s) => s.googleConnected);
  const outlookConnected = useCalendarStore((s) => s.outlookConnected);

  const checkConnection = useCallback(async () => {
    const { setGoogleConnected, setOutlookConnected } = useCalendarStore.getState();
    const [gRes, oRes] = await Promise.all([
      fetch("/api/calendar/auth/google/status").catch(() => null),
      fetch("/api/calendar/auth/outlook/status").catch(() => null),
    ]);
    if (gRes?.ok) {
      const data = await gRes.json();
      setGoogleConnected(data.connected);
    } else {
      setGoogleConnected(false);
    }
    if (oRes?.ok) {
      const data = await oRes.json();
      setOutlookConnected(data.connected);
    } else {
      setOutlookConnected(false);
    }
  }, []);

  const isConnected = googleConnected === true || outlookConnected === true;

  const fromTime = from?.getTime();
  const toTime = to?.getTime();

  const fetchEvents = useCallback(async () => {
    const { setEvents, setLoading } = useCalendarStore.getState();
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (fromTime !== undefined) params.set("from", new Date(fromTime).toISOString());
      if (toTime !== undefined) params.set("to", new Date(toTime).toISOString());
      const res = await fetch(`/api/calendar/events?${params}`);
      if (!res.ok) throw new Error();
      const data: CalendarEvent[] = await res.json();
      setEvents(data);
    } catch {
      console.error("Error al cargar eventos");
    } finally {
      setLoading(false);
    }
  }, [fromTime, toTime]);

  const syncEvents = useCallback(async () => {
    const { setSyncing } = useCalendarStore.getState();
    setSyncing(true);
    try {
      const res = await fetch("/api/calendar/sync", { method: "POST" });
      if (!res.ok) return;
      await fetchEvents();
    } catch {
      console.error("Error al sincronizar eventos");
    } finally {
      setSyncing(false);
    }
  }, [fetchEvents]);

  const disconnectGoogle = useCallback(async () => {
    const { setGoogleConnected } = useCalendarStore.getState();
    await fetch("/api/calendar/auth/google/status", { method: "DELETE" });
    setGoogleConnected(false);
    await fetchEvents();
  }, [fetchEvents]);

  const disconnectOutlook = useCallback(async () => {
    const { setOutlookConnected } = useCalendarStore.getState();
    await fetch("/api/calendar/auth/outlook/status", { method: "DELETE" });
    setOutlookConnected(false);
    await fetchEvents();
  }, [fetchEvents]);

  useEffect(() => {
    checkConnection();
  }, [checkConnection]);

  useEffect(() => {
    if (autoFetch) fetchEvents();
  }, [autoFetch, fetchEvents]);

  useEffect(() => {
    if (autoSync && isConnected) syncEvents();
  }, [autoSync, isConnected, syncEvents]);

  return {
    events,
    isLoading,
    isSyncing,
    isConnected,
    googleConnected,
    outlookConnected,
    fetchEvents,
    syncEvents,
    disconnectGoogle,
    disconnectOutlook,
    checkConnection,
  };
}
