import { create } from 'zustand';
import { persist } from 'zustand/middleware';

// The projects list itself is server data and lives in the TanStack Query cache
// (see modules/projects/hooks/use-projects.ts); this store only remembers the selection.
type ProjectsState = {
  currentProjectId: string | null;
  setCurrentProject: (projectId: string) => void;
};

export const useProjectsStore = create<ProjectsState>()(
  persist(
    (set) => ({
      currentProjectId: null,
      setCurrentProject: (projectId) => set({ currentProjectId: projectId }),
    }),
    {
      name: 'projects-storage',
      partialize: (state) => ({
        currentProjectId: state.currentProjectId,
      }),
    }
  )
);
