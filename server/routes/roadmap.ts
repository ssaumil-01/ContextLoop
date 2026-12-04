import { Router } from 'express';
import { handle, parse } from '@/lib/http';
import { requireRole } from '@/middleware/auth';
import * as roadmap from '@/modules/roadmap/actions';
import {
  generatePlanSchema,
  phaseNumberSchema,
  planContentSchema,
  refinePlanSchema,
  regeneratePhaseSchema,
  updateSectionSchema,
} from '@shared/schemas/roadmap';

export const roadmapRouter = Router();
const base = '/api/projects/:projectId/roadmap';

roadmapRouter.get(base, requireRole('member'), handle((req) => roadmap.getImplementationPlan(req.params.projectId)));
roadmapRouter.put(
  base,
  requireRole('member'),
  handle((req) => roadmap.updateImplementationPlan(req.params.projectId, parse(planContentSchema, req.body).content)),
);
roadmapRouter.get(`${base}/versions`, requireRole('member'), handle((req) => roadmap.getPlanVersionHistory(req.params.projectId)));
roadmapRouter.post(
  `${base}/generate`,
  requireRole('member'),
  handle((req) => roadmap.generatePlanWithAI(req.params.projectId, parse(generatePlanSchema, req.body))),
);
roadmapRouter.post(
  `${base}/refine`,
  requireRole('member'),
  handle((req) => roadmap.refinePlanWithAI(req.params.projectId, parse(refinePlanSchema, req.body).userPrompt)),
);
roadmapRouter.post(
  `${base}/upload`,
  requireRole('member'),
  handle((req) => roadmap.uploadPlan(req.params.projectId, parse(planContentSchema, req.body).content)),
);
// The action re-checks membership of the plan's own project.
roadmapRouter.patch(
  `${base}/plans/:planId/sections/:sectionId`,
  requireRole('member'),
  handle((req) => {
    const { content, items } = parse(updateSectionSchema, req.body);
    return roadmap.updatePlanSectionAction(req.params.planId, req.params.sectionId, content, items);
  }),
);
roadmapRouter.post(
  `${base}/phases/:phaseNumber/regenerate`,
  requireRole('member'),
  handle((req) =>
    roadmap.regeneratePhaseWithAI(
      req.params.projectId,
      parse(phaseNumberSchema, req.params.phaseNumber),
      parse(regeneratePhaseSchema, req.body).userPrompt,
    ),
  ),
);
