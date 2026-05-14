"use client";

import { useEffect, useCallback, useRef } from "react";
import { useNoteStore } from "@/store/noteStore";
import type { NoteWithRelations } from "@/types";

interface UseNotesOptions {
  projectId?: string | null;
  tagId?: string | null;
  search?: string;
  autoFetch?: boolean;
}

export function useNotes({
  projectId,
  tagId,
  search,
  autoFetch = true,
}: UseNotesOptions = {}) {
  const {
    notes,
    selectedNoteId,
    isLoading,
    setNotes,
    addNote,
    updateNote,
    removeNote,
    setSelectedNoteId,
    setLoading,
  } = useNoteStore();

  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const fetchNotes = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.set("search", search);
      if (projectId) params.set("projectId", projectId);
      if (tagId) params.set("tagId", tagId);

      const res = await fetch(`/api/notes?${params}`);
      if (!res.ok) throw new Error();
      const data: NoteWithRelations[] = await res.json();
      setNotes(data);
    } catch {
      console.error("Error al cargar notas");
    } finally {
      setLoading(false);
    }
  }, [search, projectId, tagId, setNotes, setLoading]);

  useEffect(() => {
    if (autoFetch) fetchNotes();
  }, [autoFetch, fetchNotes]);

  const createNote = async (data: {
    title: string;
    content?: string;
    projectId?: string | null;
    tagIds?: string[];
  }) => {
    const res = await fetch("/api/notes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error("Error al crear nota");
    const note: NoteWithRelations = await res.json();
    addNote(note);
    setSelectedNoteId(note.id);
    return note;
  };

  const updateNoteData = async (
    id: string,
    data: Partial<NoteWithRelations> & { tagIds?: string[] }
  ) => {
    // Optimistic update para campos escalares
    const { tagIds, ...scalarData } = data;
    if (Object.keys(scalarData).length > 0) {
      updateNote(id, scalarData);
    }

    await fetch(`/api/notes/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });

    // Re-obtener si cambiaron relaciones (tags o proyecto)
    if (tagIds !== undefined || "projectId" in data) {
      const res = await fetch(`/api/notes/${id}`);
      if (res.ok) {
        const fresh: NoteWithRelations = await res.json();
        updateNote(id, fresh);
      }
    }
  };

  // Guardado automático con debounce
  const saveNoteDebounced = useCallback(
    (id: string, data: Partial<NoteWithRelations>) => {
      updateNote(id, data);
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      saveTimerRef.current = setTimeout(async () => {
        await fetch(`/api/notes/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        });
      }, 800);
    },
    [updateNote]
  );

  const deleteNote = async (id: string) => {
    removeNote(id);
    await fetch(`/api/notes/${id}`, { method: "DELETE" });
  };

  const selectedNote = notes.find((n) => n.id === selectedNoteId) ?? null;

  return {
    notes,
    selectedNote,
    selectedNoteId,
    isLoading,
    fetchNotes,
    createNote,
    updateNote: updateNoteData,
    saveNoteDebounced,
    deleteNote,
    setSelectedNoteId,
  };
}
