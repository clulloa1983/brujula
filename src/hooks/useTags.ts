"use client";

import { useState, useEffect, useCallback } from "react";
import type { Tag } from "@/types";

export function useTags() {
  const [tags, setTags] = useState<Tag[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const fetchTags = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/tags");
      if (!res.ok) throw new Error();
      setTags(await res.json());
    } catch {
      console.error("Error al cargar etiquetas");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => { fetchTags(); }, [fetchTags]);

  const createTag = async (name: string, color: string): Promise<Tag | null> => {
    try {
      const res = await fetch("/api/tags", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, color }),
      });
      if (!res.ok) throw new Error();
      const tag: Tag = await res.json();
      setTags((prev) => [...prev, tag].sort((a, b) => a.name.localeCompare(b.name)));
      return tag;
    } catch {
      return null;
    }
  };

  const updateTag = async (id: string, data: Partial<Pick<Tag, "name" | "color">>) => {
    try {
      const res = await fetch(`/api/tags/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error();
      const updated: Tag = await res.json();
      setTags((prev) => prev.map((t) => (t.id === id ? updated : t)));
      return updated;
    } catch {
      return null;
    }
  };

  const deleteTag = async (id: string) => {
    try {
      const res = await fetch(`/api/tags/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      setTags((prev) => prev.filter((t) => t.id !== id));
      return true;
    } catch {
      return false;
    }
  };

  return { tags, isLoading, fetchTags, createTag, updateTag, deleteTag };
}
