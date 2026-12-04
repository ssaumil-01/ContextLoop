import { Router } from 'express';
import { handle, parse } from '@/lib/http';
import { requireRole } from '@/middleware/auth';
import * as insight from '@/modules/insight/actions';
import * as evaluations from '@/modules/insight/evaluation-actions';
import {
  dateRangeQuerySchema,
  evaluationHistoryQuerySchema,
  recordEvaluationSchema,
} from '@shared/schemas/insight';

export const insightRouter = Router();
const base = '/api/projects/:projectId/insight';

insightRouter.get(
  `${base}/analytics`,
  requireRole('member'),
  handle((req) => insight.getAnalytics(req.params.projectId, parse(dateRangeQuerySchema, req.query).range)),
);
insightRouter.post(
  `${base}/narrative`,
  requireRole('member'),
  handle((req) => insight.generateNarrative(req.params.projectId, parse(dateRangeQuerySchema, req.body).range)),
);
insightRouter.post(
  `${base}/suggestions`,
  requireRole('member'),
  handle((req) => insight.generateSuggestions(req.params.projectId, parse(dateRangeQuerySchema, req.body).range)),
);
insightRouter.post(
  `${base}/evaluations`,
  requireRole('member'),
  handle((req) =>
    evaluations.recordAiEvaluation({ ...parse(recordEvaluationSchema, req.body), projectId: req.params.projectId }),
  ),
);
insightRouter.get(
  `${base}/evaluations`,
  requireRole('member'),
  handle((req) =>
    evaluations.getEvaluationHistory(req.params.projectId, parse(evaluationHistoryQuerySchema, req.query).featureType),
  ),
);
