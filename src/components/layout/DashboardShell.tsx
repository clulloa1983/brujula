"use client";

import { useState, useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { Menu } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Sidebar } from "./Sidebar";
import { CommandPalette } from "./CommandPalette";
import { ProjectModal, type ProjectFormData } from "@/components/projects/ProjectModal";
import { useUiStore } from "@/store/uiStore";
import { useKeyboardShortcuts } from "@/hooks/useKeyboardShortcuts";
import { useOpenTaskForm } from "@/hooks/useOpenTaskForm";
import { useProjects } from "@/hooks/useProjects";

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const { setCommandPaletteOpen, mobileSidebarOpen, setMobileSidebarOpen } = useUiStore();
  const openTaskForm = useOpenTaskForm();
  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const { projects, createProject } = useProjects({ autoFetch: true });
  const router = useRouter();
  const pathname = usePathname();
  const [isMobile, setIsMobile] = useState(false);

  useKeyboardShortcuts();

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 1024);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  // Cerrar sidebar móvil al navegar
  useEffect(() => {
    setMobileSidebarOpen(false);
  }, [pathname, setMobileSidebarOpen]);

  const handleSaveProject = async (data: ProjectFormData) => {
    const project = await createProject(data);
    router.push(`/project/${project.id}`);
  };

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Sidebar desktop */}
      {!isMobile && (
        <Sidebar
          onAddTask={openTaskForm}
          onOpenSearch={() => setCommandPaletteOpen(true)}
          onNewProject={() => setProjectModalOpen(true)}
        />
      )}

      {/* Sidebar móvil: overlay */}
      {isMobile && (
        <>
          <div
            className={cn(
              "fixed inset-0 z-40 bg-black/50 transition-opacity duration-200",
              mobileSidebarOpen ? "opacity-100" : "pointer-events-none opacity-0"
            )}
            onClick={() => setMobileSidebarOpen(false)}
          />
          <div
            className={cn(
              "fixed inset-y-0 left-0 z-50 transition-transform duration-200",
              mobileSidebarOpen ? "translate-x-0" : "-translate-x-full"
            )}
          >
            <Sidebar
              onAddTask={() => { openTaskForm(); setMobileSidebarOpen(false); }}
              onOpenSearch={() => { setCommandPaletteOpen(true); setMobileSidebarOpen(false); }}
              onNewProject={() => { setProjectModalOpen(true); setMobileSidebarOpen(false); }}
              forceMobileExpanded
            />
          </div>
        </>
      )}

      <main className="flex-1 overflow-auto">
        {/* Barra superior móvil */}
        {isMobile && (
          <div className="sticky top-0 z-30 flex items-center gap-2 border-b border-border bg-background px-4 py-2">
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={() => setMobileSidebarOpen(true)}
            >
              <Menu className="h-5 w-5" />
            </Button>
            <span className="text-sm font-medium text-muted-foreground">Brújula</span>
          </div>
        )}
        {children}
      </main>

      <CommandPalette />
      <ProjectModal
        open={projectModalOpen}
        onClose={() => setProjectModalOpen(false)}
        onSave={handleSaveProject}
        projects={projects}
      />
    </div>
  );
}
