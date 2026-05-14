"use client";

import { create } from "zustand";
import type { ProjectWithChildren } from "@/types";

interface ProjectState {
  projects: ProjectWithChildren[];
  isLoading: boolean;
  setProjects: (projects: ProjectWithChildren[]) => void;
  addProject: (project: ProjectWithChildren) => void;
  updateProject: (id: string, data: Partial<ProjectWithChildren>) => void;
  removeProject: (id: string) => void;
  setLoading: (loading: boolean) => void;
}

export const useProjectStore = create<ProjectState>((set) => ({
  projects: [],
  isLoading: false,
  setProjects: (projects) => set({ projects }),
  addProject: (project) =>
    set((state) => ({ projects: [...state.projects, project] })),
  updateProject: (id, data) =>
    set((state) => ({
      projects: state.projects.map((p) =>
        p.id === id ? { ...p, ...data } : p
      ),
    })),
  removeProject: (id) =>
    set((state) => ({
      projects: state.projects.filter((p) => p.id !== id),
    })),
  setLoading: (isLoading) => set({ isLoading }),
}));
