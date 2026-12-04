import { useQuery } from '@tanstack/react-query';
import { unwrap } from '@/lib/api';
import { useProjectsStore } from '@/stores/projects-store';
import { getProjects } from '@/modules/projects/api';

export const projectsKey = ['projects'] as const;

export function useProjects() {
  const query = useQuery({ queryKey: projectsKey, queryFn: () => unwrap(getProjects()) });
  return { projects: query.data ?? [], isLoading: query.isPending };
}

/** Replaces projects-store getCurrentProject(): the selected project, once the list is loaded. */
export function useCurrentProject() {
  const { projects } = useProjects();
  const currentProjectId = useProjectsStore((s) => s.currentProjectId);
  return projects.find((p) => p.id === currentProjectId) ?? null;
}
