"use client";

import { useRef } from "react";
import { toast } from "sonner";

interface UndoOptions {
  message: string;
  onUndo: () => void | Promise<void>;
  duration?: number;
}

export function useUndoAction() {
  const undoRef = useRef<(() => void) | null>(null);

  const showUndo = ({ message, onUndo, duration = 5000 }: UndoOptions) => {
    // Cancelar toast anterior si lo hay
    undoRef.current?.();

    const toastId = toast(message, {
      duration,
      action: {
        label: "Deshacer",
        onClick: () => {
          onUndo();
          toast.dismiss(toastId);
        },
      },
    });

    undoRef.current = () => toast.dismiss(toastId);
  };

  return { showUndo };
}
