"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useUiStore } from "@/store/uiStore";
import { useOpenTaskForm } from "./useOpenTaskForm";

export function useKeyboardShortcuts() {
  const router = useRouter();
  const openTaskForm = useOpenTaskForm();
  const openTaskFormRef = useRef(openTaskForm);

  useEffect(() => {
    openTaskFormRef.current = openTaskForm;
  }, [openTaskForm]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement).tagName;
      const isTyping = tag === "INPUT" || tag === "TEXTAREA" || (e.target as HTMLElement).isContentEditable;

      const store = useUiStore.getState();

      // Ctrl+K — abrir command palette
      if (e.key === "k" && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        store.setCommandPaletteOpen(true);
        return;
      }

      // Escape — cerrar sidebar móvil (TaskForm maneja su propio Escape)
      if (e.key === "Escape") {
        if (store.mobileSidebarOpen) {
          store.setMobileSidebarOpen(false);
          return;
        }
        return;
      }

      // Atajos de un solo tecla — solo si NO está escribiendo
      if (isTyping) return;

      switch (e.key) {
        case "q":
        case "Q":
          openTaskFormRef.current();
          break;
        case "1":
          router.push("/inbox");
          break;
        case "2":
          router.push("/today");
          break;
        case "3":
          router.push("/upcoming");
          break;
      }
    };

    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [router]);
}
