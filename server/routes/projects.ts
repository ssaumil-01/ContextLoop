import { Router } from 'express';
import { handle, parse } from '@/lib/http';
import { requireAuth, requireRole } from '@/middleware/auth';
import * as projects from '@/modules/projects/actions';
import { createProjectSchema, updateProjectSchema } from '@shared/schemas/projects';

export const projectsRouter = Router();

projectsRouter.get('/api/projects', requireAuth, handle(() => projects.getProjects()));
projectsRouter.post(
  '/api/projects',
  requireAuth,
  handle((req) => projects.createProject(parse(createProjectSchema, req.body))),
);
projectsRouter.get(
  '/api/projects/:projectId',
  requireRole('member'),
  handle((req) => projects.getProject(req.params.projectId)),
);
projectsRouter.patch(
  '/api/projects/:projectId',
  requireRole('admin'),
  handle((req) => projects.updateProjectAction(req.params.projectId, parse(updateProjectSchema, req.body))),
);
projectsRouter.delete(
  '/api/projects/:projectId',
  requireRole('owner'),
  handle((req) => projects.deleteProjectAction(req.params.projectId)),
);
