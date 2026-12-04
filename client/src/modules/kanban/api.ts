import type * as Kanban from '@server/modules/kanban/actions';
import type * as Deps from '@server/modules/kanban/dependency-actions';
import type { TaskStatus } from '@server/core/db/schema';
import type { CreateTaskInput, UpdateTaskInput } from '@/types';
import { api, type ActionResult } from '@/lib/api';

const base = (projectId: string) => `/api/projects/${projectId}`;

export const getTasks = (projectId: string) =>
  api<ActionResult<typeof Kanban.getTasks>>('GET', `${base(projectId)}/tasks`);

export const createTask = ({ projectId, ...input }: CreateTaskInput) =>
  api<ActionResult<typeof Kanban.createTask>>('POST', `${base(projectId)}/tasks`, input);

export const updateTask = ({ id, projectId, ...input }: UpdateTaskInput) =>
  api<ActionResult<typeof Kanban.updateTask>>('PATCH', `${base(projectId ?? '')}/tasks/${id}`, input);

export const deleteTask = (taskId: string, projectId: string) =>
  api<ActionResult<typeof Kanban.deleteTask>>('DELETE', `${base(projectId)}/tasks/${taskId}`);

export const moveTask = (taskId: string, newStatus: TaskStatus, projectId: string) =>
  api<ActionResult<typeof Kanban.moveTask>>('PATCH', `${base(projectId)}/tasks/${taskId}/status`, { status: newStatus });

// The old action only needed the task id; the URL now also carries its project.
export const getTaskEvents = (taskId: string, projectId: string) =>
  api<ActionResult<typeof Kanban.getTaskEvents>>('GET', `${base(projectId)}/tasks/${taskId}/events`);

export const getDependencies = (projectId: string) =>
  api<ActionResult<typeof Deps.getDependencies>>('GET', `${base(projectId)}/dependencies`);

export const createDependency = ({ projectId, ...input }: { projectId: string; taskId: string; dependsOnTaskId: string }) =>
  api<ActionResult<typeof Deps.createDependency>>('POST', `${base(projectId)}/dependencies`, input);

export const deleteDependency = (input: { projectId: string; taskId: string; dependsOnTaskId: string }) =>
  api<ActionResult<typeof Deps.deleteDependency>>(
    'DELETE',
    `${base(input.projectId)}/dependencies/${input.taskId}/${input.dependsOnTaskId}`,
  );

export const getProjectCriticalPath = (projectId: string) =>
  api<ActionResult<typeof Deps.getProjectCriticalPath>>('GET', `${base(projectId)}/critical-path`);
