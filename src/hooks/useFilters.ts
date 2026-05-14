"use client";

import { useState, useEffect, useCallback } from "react";
import type { Filter } from "@/types";
import type { TaskWithRelations } from "@/types";

export interface FilterQuery {
  priority?: string[];
  tags?: string[];
  project?: string;
  status?: string[];
  search?: string;
}

export function useFilters() {
  const [filters, setFilters] = useState<Filter[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const fetchFilters = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/filters");
      if (!res.ok) throw new Error();
      setFilters(await res.json());
    } catch {
      console.error("Error al cargar filtros");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchFilters();
  }, [fetchFilters]);

  const createFilter = async (data: {
    name: string;
    icon?: string | null;
    color?: string | null;
    query: FilterQuery;
  }): Promise<Filter | null> => {
    try {
      const res = await fetch("/api/filters", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error();
      const filter: Filter = await res.json();
      setFilters((prev) => [...prev, filter]);
      return filter;
    } catch {
      return null;
    }
  };

  const updateFilter = async (
    id: string,
    data: Partial<{ name: string; icon: string | null; color: string | null; query: FilterQuery }>
  ): Promise<Filter | null> => {
    try {
      const res = await fetch(`/api/filters/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error();
      const updated: Filter = await res.json();
      setFilters((prev) => prev.map((f) => (f.id === id ? updated : f)));
      return updated;
    } catch {
      return null;
    }
  };

  const deleteFilter = async (id: string): Promise<boolean> => {
    try {
      const res = await fetch(`/api/filters/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      setFilters((prev) => prev.filter((f) => f.id !== id));
      return true;
    } catch {
      return false;
    }
  };

  // Ejecutar un query de filtro y obtener las tareas resultantes
  const applyFilter = async (query: FilterQuery): Promise<TaskWithRelations[]> => {
    try {
      const res = await fetch("/api/tasks/filter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(query),
      });
      if (!res.ok) throw new Error();
      return await res.json();
    } catch {
      console.error("Error al aplicar filtro");
      return [];
    }
  };

  return { filters, isLoading, fetchFilters, createFilter, updateFilter, deleteFilter, applyFilter };
}
