"use client";

import { create } from "zustand";
import type { CalendarEvent } from "@prisma/client";

interface CalendarStore {
  events: CalendarEvent[];
  isLoading: boolean;
  isSyncing: boolean;
  googleConnected: boolean | null;
  outlookConnected: boolean | null;
  setEvents: (events: CalendarEvent[]) => void;
  setLoading: (loading: boolean) => void;
  setSyncing: (syncing: boolean) => void;
  setGoogleConnected: (connected: boolean) => void;
  setOutlookConnected: (connected: boolean) => void;
}

export const useCalendarStore = create<CalendarStore>((set) => ({
  events: [],
  isLoading: false,
  isSyncing: false,
  googleConnected: null,
  outlookConnected: null,
  setEvents: (events) => set({ events }),
  setLoading: (isLoading) => set({ isLoading }),
  setSyncing: (isSyncing) => set({ isSyncing }),
  setGoogleConnected: (googleConnected) => set({ googleConnected }),
  setOutlookConnected: (outlookConnected) => set({ outlookConnected }),
}));
