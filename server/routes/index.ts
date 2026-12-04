import type { Router } from 'express';
import { agentRouter } from './agent';
import { authRouter } from './auth';
import { chatRouter } from './chat';
import { githubRouter } from './github';
import { insightRouter } from './insight';
import { invitesRouter } from './invites';
import { kanbanRouter } from './kanban';
import { projectsRouter } from './projects';
import { ragRouter } from './rag';
import { roadmapRouter } from './roadmap';
import { webhooksRouter } from './webhooks';

/** Routes that read the raw request body; mounted before express.json(). */
export const rawBodyRouters: Router[] = [webhooksRouter];

/** JSON API routes, mounted after the session middleware. */
export const apiRouters: Router[] = [
  authRouter,
  projectsRouter,
  kanbanRouter,
  chatRouter,
  agentRouter,
  roadmapRouter,
  insightRouter,
  invitesRouter,
  githubRouter,
  ragRouter,
];
