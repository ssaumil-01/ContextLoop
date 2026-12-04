import { Router } from 'express';
import { handle, parse } from '@/lib/http';
import { requireRole } from '@/middleware/auth';
import * as agent from '@/modules/agent/actions';
import { acceptTasksSchema, generateTasksSchema } from '@shared/schemas/agent';

export const agentRouter = Router();
const base = '/api/projects/:projectId/agent';

// Synchronous (Architect graph runs inside the request); server/proxy timeouts are disabled for this.
agentRouter.post(
  `${base}/generate`,
  requireRole('member'),
  handle((req) => agent.generateTasks({ ...parse(generateTasksSchema, req.body), projectId: req.params.projectId })),
);
agentRouter.post(
  `${base}/accept`,
  requireRole('member'),
  handle((req) => agent.acceptGeneratedTasks(req.params.projectId, parse(acceptTasksSchema, req.body).tasks)),
);
agentRouter.get(`${base}/history`, requireRole('member'), handle((req) => agent.getGenerationHistory(req.params.projectId)));
