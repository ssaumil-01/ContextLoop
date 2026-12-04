import { useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { Task, TaskStatus } from '@server/core/db/schema';
import { unwrap } from '@/lib/api';
import { getDependencies, getProjectCriticalPath, getTasks } from '@/modules/kanban/api';

export const tasksKey = (projectId: string) => ['project', projectId, 'tasks'] as const;
export const dependenciesKey = (projectId: string) => ['project', projectId, 'dependencies'] as const;
export const criticalPathKey = (projectId: string) => ['project', projectId, 'critical-path'] as const;

export function useTasks(projectId: string) {
  const query = useQuery({ queryKey: tasksKey(projectId), queryFn: () => unwrap(getTasks(projectId)) });
  return { tasks: query.data ?? [], isLoading: query.isPending };
}

/**
 * The operations the old Zustand tasks-store offered, applied to this project's tasks in the
 * Query cache. Board, task modal, create form and the realtime hook all write through here,
 * so there is only one copy of the task list.
 */
export function useTaskCache(projectId: string) {
  const queryClient = useQueryClient();

  return useMemo(() => {
    const update = (fn: (tasks: Task[]) => Task[]) =>
      queryClient.setQueryData<Task[]>(tasksKey(projectId), (old) => (old ? fn(old) : old));

    return {
      // Ignores a task that is already there (realtime INSERT after our own create): no duplicate cards.
      addTask: (task: Task) => update((tasks) => (tasks.some((t) => t.id === task.id) ? tasks : [...tasks, task])),
      updateTask: (taskId: string, updates: Partial<Task>) =>
        update((tasks) => tasks.map((t) => (t.id === taskId ? { ...t, ...updates } : t))),
      deleteTask: (taskId: string) => update((tasks) => tasks.filter((t) => t.id !== taskId)),
      optimisticMoveTask: (taskId: string, newStatus: TaskStatus) =>
        update((tasks) => tasks.map((t) => (t.id === taskId ? { ...t, status: newStatus } : t))),
      revertOptimisticUpdate: (taskId: string, originalTask: Task) =>
        update((tasks) => tasks.map((t) => (t.id === taskId ? originalTask : t))),
      reorderTasks: (activeId: string, overId: string, status: TaskStatus) =>
        update((tasks) => reorderWithinColumn(tasks, activeId, overId, status)),
    };
  }, [queryClient, projectId]);
}

/** Client-only order inside one column (moved unchanged from tasks-store). */
export function reorderWithinColumn(tasks: Task[], activeId: string, overId: string, status: TaskStatus): Task[] {
  const allTasks = [...tasks];
  // Get tasks in this column in their current array order
  const columnTaskIds = allTasks
    .map((t, i) => ({ task: t, index: i }))
    .filter((item) => item.task.status === status);

  const activeEntry = columnTaskIds.find((item) => item.task.id === activeId);
  const overEntry = columnTaskIds.find((item) => item.task.id === overId);

  if (!activeEntry || !overEntry) return tasks;

  // Remove the active task from its current position
  allTasks.splice(activeEntry.index, 1);

  // Find the new position of the over task (index may have shifted after removal)
  const newOverIndex = allTasks.findIndex((t) => t.id === overId);
  if (newOverIndex === -1) return tasks;

  // Insert the active task at the over task's position
  allTasks.splice(newOverIndex, 0, activeEntry.task);

  return allTasks;
}

export function useDependencies(projectId: string, enabled = true) {
  return useQuery({
    queryKey: dependenciesKey(projectId),
    queryFn: () => unwrap(getDependencies(projectId)),
    enabled,
  });
}

export function useCriticalPath(projectId: string) {
  return useQuery({ queryKey: criticalPathKey(projectId), queryFn: () => unwrap(getProjectCriticalPath(projectId)) });
}

/** Replaces the 'task-dependencies-changed' window event: refetch the graph and the modal's list. */
export function useInvalidateDependencies(projectId: string) {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: dependenciesKey(projectId) }),
      queryClient.invalidateQueries({ queryKey: criticalPathKey(projectId) }),
    ]);
}
