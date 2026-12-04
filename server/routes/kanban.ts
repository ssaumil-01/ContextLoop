import { Router } from 'express';
import { handle, parse } from '@/lib/http';
import { requireRole } from '@/middleware/auth';
import * as kanban from '@/modules/kanban/actions';
import * as deps from '@/modules/kanban/dependency-actions';
import {
  createTaskSchema,
  dependencySchema,
  moveTaskSchema,
  updateTaskSchema,
} from '@shared/schemas/kanban';

export const kanbanRouter = Router();
const base = '/api/projects/:projectId';

kanbanRouter.get(`${base}/tasks`, requireRole('member'), handle((req) => kanban.getTasks(req.params.projectId)));
kanbanRouter.post(
  `${base}/tasks`,
  requireRole('member'),
  handle((req) => kanban.createTask({ ...parse(createTaskSchema, req.body), projectId: req.params.projectId })),
);
kanbanRouter.patch(
  `${base}/tasks/:taskId`,
  requireRole('member'),
  handle((req) =>
    kanban.updateTask({
      ...parse(updateTaskSchema, req.body),
      id: req.params.taskId,
      projectId: req.params.projectId,
    }),
  ),
);
kanbanRouter.delete(
  `${base}/tasks/:taskId`,
  requireRole('admin'),
  handle((req) => kanban.deleteTask(req.params.taskId, req.params.projectId)),
);
kanbanRouter.patch(
  `${base}/tasks/:taskId/status`,
  requireRole('member'),
  handle((req) => kanban.moveTask(req.params.taskId, parse(moveTaskSchema, req.body).status, req.params.projectId)),
);
// The action re-checks membership of the task's own project.
kanbanRouter.get(
  `${base}/tasks/:taskId/events`,
  requireRole('member'),
  handle((req) => kanban.getTaskEvents(req.params.taskId)),
);

kanbanRouter.get(`${base}/dependencies`, requireRole('member'), handle((req) => deps.getDependencies(req.params.projectId)));
kanbanRouter.post(
  `${base}/dependencies`,
  requireRole('member'),
  handle((req) => deps.createDependency({ ...parse(dependencySchema, req.body), projectId: req.params.projectId })),
);
kanbanRouter.delete(
  `${base}/dependencies/:taskId/:dependsOnTaskId`,
  requireRole('member'),
  handle((req) =>
    deps.deleteDependency({
      projectId: req.params.projectId,
      taskId: req.params.taskId,
      dependsOnTaskId: req.params.dependsOnTaskId,
    }),
  ),
);
kanbanRouter.get(
  `${base}/critical-path`,
  requireRole('member'),
  handle((req) => deps.getProjectCriticalPath(req.params.projectId)),
);
