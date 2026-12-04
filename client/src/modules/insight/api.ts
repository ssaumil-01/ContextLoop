import type * as Insight from '@server/modules/insight/actions';
import type * as Evaluations from '@server/modules/insight/evaluation-actions';
import type { DateRangeFilter } from '@/types';
import { api, qs, type ActionResult } from '@/lib/api';

const base = (projectId: string) => `/api/projects/${projectId}/insight`;

export const getAnalytics = (projectId: string, dateRange: DateRangeFilter) =>
  api<ActionResult<typeof Insight.getAnalytics>>('GET', `${base(projectId)}/analytics${qs({ range: dateRange })}`);
export const generateNarrative = (projectId: string, dateRange: DateRangeFilter) =>
  api<ActionResult<typeof Insight.generateNarrative>>('POST', `${base(projectId)}/narrative`, { range: dateRange });
export const generateSuggestions = (projectId: string, dateRange: DateRangeFilter) =>
  api<ActionResult<typeof Insight.generateSuggestions>>('POST', `${base(projectId)}/suggestions`, { range: dateRange });
export const recordAiEvaluation = ({ projectId, ...input }: Parameters<typeof Evaluations.recordAiEvaluation>[0]) =>
  api<ActionResult<typeof Evaluations.recordAiEvaluation>>('POST', `${base(projectId)}/evaluations`, input);
export const getEvaluationHistory = (projectId: string, featureType?: string) =>
  api<ActionResult<typeof Evaluations.getEvaluationHistory>>('GET', `${base(projectId)}/evaluations${qs({ featureType })}`);
