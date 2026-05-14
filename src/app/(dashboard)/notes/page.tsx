"use client";

import { FileText } from "lucide-react";
import { useNotes } from "@/hooks/useNotes";
import { useProjects } from "@/hooks/useProjects";
import { useTags } from "@/hooks/useTags";
import { NoteList } from "@/components/notes/NoteList";
import { NoteEditor } from "@/components/notes/NoteEditor";
import { toast } from "sonner";

export default function NotesPage() {
  const { notes, selectedNote, selectedNoteId, isLoading, createNote, updateNote, deleteNote, setSelectedNoteId } =
    useNotes();
  const { projects } = useProjects();
  const { tags } = useTags();

  const handleCreateNote = async () => {
    try {
      await createNote({ title: "Nueva nota", content: "" });
    } catch {
      toast.error("No se pudo crear la nota");
    }
  };

  const handleSave = async (
    id: string,
    data: Parameters<typeof updateNote>[1]
  ) => {
    try {
      await updateNote(id, data);
    } catch {
      toast.error("Error al guardar la nota");
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteNote(id);
      toast.success("Nota eliminada");
    } catch {
      toast.error("No se pudo eliminar la nota");
    }
  };

  return (
    <div className="flex h-full overflow-hidden">
      {/* Panel izquierdo: lista */}
      <div className="w-72 shrink-0">
        <NoteList
          notes={notes}
          selectedNoteId={selectedNoteId}
          projects={projects}
          tags={tags}
          isLoading={isLoading}
          onSelectNote={setSelectedNoteId}
          onCreateNote={handleCreateNote}
        />
      </div>

      {/* Panel derecho: editor */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {selectedNote ? (
          <NoteEditor
            key={selectedNote.id}
            note={selectedNote}
            projects={projects}
            tags={tags}
            onSave={handleSave}
            onDelete={handleDelete}
          />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
            <FileText className="h-12 w-12 text-muted-foreground/30" />
            <div className="space-y-1">
              <p className="text-sm font-medium text-muted-foreground">
                Selecciona una nota
              </p>
              <p className="text-xs text-muted-foreground/70">
                o{" "}
                <button
                  onClick={handleCreateNote}
                  className="text-primary hover:underline"
                >
                  crea una nueva
                </button>
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
