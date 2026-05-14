"use client";

import { useEffect, useCallback } from "react";
import { useProjectStore } from "@/store/projectStore";
import type { ProjectWithChildren } from "@/types";

export function useProjects({ autoFetch = true }: { autoFetch?: boolean } = {}) {
  const { projects, setProjects, addProject, updateProject, removeProject, isLoading, setLoading } =
    useProjectStore();

  const fetchProjects = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/projects");
      if (!res.ok) throw new Error();
      const data: ProjectWithChildren[] = await res.json();
      setProjects(data);
    } catch {
      console.error("Error al cargar proyectos");
    } finally {
      setLoading(false);
    }
  }, [setProjects, setLoading]);

  useEffect(() => {
    if (autoFetch) fetchProjects();
  }, [autoFetch, fetchProjects]);

  const createProject = async (data: {
    name: string;
    color?: string;
    type?: string;
    parentId?: string | null;
    isFavorite?: boolean;
    defaultView?: string;
  }) => {
    const res = await fetch("/api/projects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error("Error al crear proyecto");
    const project: ProjectWithChildren = await res.json();
    addProject(project);
    return project;
  };

  const updateProjectData = async (id: string, data: Partial<ProjectWithChildren>) => {
    const res = await fetch(`/api/projects/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error("Error al actualizar proyecto");
    const updated: ProjectWithChildren = await res.json();
    updateProject(id, updated);
    return updated;
  };

  const deleteProject = async (id: string) => {
    removeProject(id);
    await fetch(`/api/projects/${id}`, { method: "DELETE" });
  };

  const toggleFavorite = async (id: string) => {
    const project = projects.find((p) => p.id === id);
    if (!project) return;
    await updateProjectData(id, { isFavorite: !project.isFavorite });
  };

  return {
    projects,
    isLoading,
    fetchProjects,
    createProject,
    updateProject: updateProjectData,
    deleteProject,
    toggleFavorite,
  };
}
