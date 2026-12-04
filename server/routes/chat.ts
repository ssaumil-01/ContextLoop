import { Router } from 'express';
import { handle, parse } from '@/lib/http';
import { requireRole } from '@/middleware/auth';
import * as chat from '@/modules/chat/actions';
import { sendChatMessageSchema } from '@shared/schemas/chat';

export const chatRouter = Router();
const base = '/api/projects/:projectId/chat';

chatRouter.get(`${base}/messages`, requireRole('member'), handle((req) => chat.loadChatHistory(req.params.projectId)));
chatRouter.post(
  `${base}/messages`,
  requireRole('member'),
  handle((req) => chat.sendChatMessage(req.params.projectId, parse(sendChatMessageSchema, req.body).message)),
);
chatRouter.delete(`${base}/messages`, requireRole('admin'), handle((req) => chat.clearChat(req.params.projectId)));
chatRouter.get(
  `${base}/jobs/:jobId`,
  requireRole('member'),
  handle((req) => chat.getChatJobStatus(req.params.projectId, req.params.jobId)),
);
