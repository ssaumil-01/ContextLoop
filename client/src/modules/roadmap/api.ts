import type * as Roadmap from '@server/modules/roadmap/actions';
import { api, type ActionResult } from '@/lib/api';

const base = (projectId: string) => `/api/projects/${projectId}/roadmap`;

export const getImplementationPlan = (projectId: string) =>
  api<ActionResult<typeof Roadmap.getImplementationPlan>>('GET', base(projectId));
export const getPlanVersionHistory = (projectId: string) =>
  api<ActionResult<typeof Roadmap.getPlanVersionHistory>>('GET', `${base(projectId)}/versions`);
export const generatePlanWithAI = (projectId: string, details: Parameters<typeof Roadmap.generatePlanWithAI>[1]) =>
  api<ActionResult<typeof Roadmap.generatePlanWithAI>>('POST', `${base(projectId)}/generate`, details);
export const refinePlanWithAI = (projectId: string, userPrompt: string) =>
  api<ActionResult<typeof Roadmap.refinePlanWithAI>>('POST', `${base(projectId)}/refine`, { userPrompt });
export const uploadPlan = (projectId: string, content: string) =>
  api<ActionResult<typeof Roadmap.uploadPlan>>('POST', `${base(projectId)}/upload`, { content });
export const updateImplementationPlan = (projectId: string, content: string) =>
  api<ActionResult<typeof Roadmap.updateImplementationPlan>>('PUT', base(projectId), { content });
// The old action only needed the plan id; the URL now also carries its project.
export const updatePlanSectionAction = (
  projectId: string,
  planId: string,
  sectionId: string,
  content: string,
  items: string[],
) =>
  api<ActionResult<typeof Roadmap.updatePlanSectionAction>>(
    'PATCH',
    `${base(projectId)}/plans/${planId}/sections/${encodeURIComponent(sectionId)}`,
    { content, items },
  );
export const regeneratePhaseWithAI = (projectId: string, phaseNumber: number, userPrompt?: string) =>
  api<ActionResult<typeof Roadmap.regeneratePhaseWithAI>>('POST', `${base(projectId)}/phases/${phaseNumber}/regenerate`, {
    userPrompt,
  });
