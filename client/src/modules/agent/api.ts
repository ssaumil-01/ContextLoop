import type * as Agent from '@server/modules/agent/actions';
import type { GeneratedTask, TaskGenerationRequest } from '@/types';
import { api, type ActionResult } from '@/lib/api';

const base = (projectId: string) => `/api/projects/${projectId}/agent`;

export const generateTasks = ({ projectId, ...input }: TaskGenerationRequest) =>
  api<ActionResult<typeof Agent.generateTasks>>('POST', `${base(projectId)}/generate`, input);
export const acceptGeneratedTasks = (projectId: string, tasks: GeneratedTask[]) =>
  api<ActionResult<typeof Agent.acceptGeneratedTasks>>('POST', `${base(projectId)}/accept`, { tasks });
export const getGenerationHistory = (projectId: string) =>
  api<ActionResult<typeof Agent.getGenerationHistory>>('GET', `${base(projectId)}/history`);
