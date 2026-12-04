import type * as Projects from '@server/modules/projects/actions';
import { api, type ActionResult } from '@/lib/api';

export const getProjects = () => api<ActionResult<typeof Projects.getProjects>>('GET', '/api/projects');
export const createProject = (data: { name: string; description?: string }) =>
  api<ActionResult<typeof Projects.createProject>>('POST', '/api/projects', data);
export const getProject = (projectId: string) =>
  api<ActionResult<typeof Projects.getProject>>('GET', `/api/projects/${projectId}`);
export const updateProjectAction = (projectId: string, data: { name?: string; description?: string }) =>
  api<ActionResult<typeof Projects.updateProjectAction>>('PATCH', `/api/projects/${projectId}`, data);
export const deleteProjectAction = (projectId: string) =>
  api<ActionResult<typeof Projects.deleteProjectAction>>('DELETE', `/api/projects/${projectId}`);
