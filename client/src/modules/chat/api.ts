import type * as Chat from '@server/modules/chat/actions';
import { api, type ActionResult } from '@/lib/api';

const base = (projectId: string) => `/api/projects/${projectId}/chat`;

export const loadChatHistory = (projectId: string) =>
  api<ActionResult<typeof Chat.loadChatHistory>>('GET', `${base(projectId)}/messages`);
export const sendChatMessage = (projectId: string, message: string) =>
  api<ActionResult<typeof Chat.sendChatMessage>>('POST', `${base(projectId)}/messages`, { message });
export const getChatJobStatus = (projectId: string, jobId: string) =>
  api<ActionResult<typeof Chat.getChatJobStatus>>('GET', `${base(projectId)}/jobs/${encodeURIComponent(jobId)}`);
export const clearChat = (projectId: string) =>
  api<ActionResult<typeof Chat.clearChat>>('DELETE', `${base(projectId)}/messages`);
