"use client";

import { create } from "zustand";
import type { NoteWithRelations } from "@/types";

interface NoteState {
  notes: NoteWithRelations[];
  selectedNoteId: string | null;
  isLoading: boolean;
  setNotes: (notes: NoteWithRelations[]) => void;
  addNote: (note: NoteWithRelations) => void;
  updateNote: (id: string, data: Partial<NoteWithRelations>) => void;
  removeNote: (id: string) => void;
  setSelectedNoteId: (id: string | null) => void;
  setLoading: (loading: boolean) => void;
}

export const useNoteStore = create<NoteState>((set) => ({
  notes: [],
  selectedNoteId: null,
  isLoading: false,
  setNotes: (notes) => set({ notes }),
  addNote: (note) => set((state) => ({ notes: [note, ...state.notes] })),
  updateNote: (id, data) =>
    set((state) => ({
      notes: state.notes.map((n) => (n.id === id ? { ...n, ...data } : n)),
    })),
  removeNote: (id) =>
    set((state) => ({
      notes: state.notes.filter((n) => n.id !== id),
      selectedNoteId: state.selectedNoteId === id ? null : state.selectedNoteId,
    })),
  setSelectedNoteId: (id) => set({ selectedNoteId: id }),
  setLoading: (isLoading) => set({ isLoading }),
}));
