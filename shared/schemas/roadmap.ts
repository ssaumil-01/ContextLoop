import { z } from 'zod';

export const generatePlanSchema = z.object({
  name: z.string(),
  description: z.string().optional(),
  techStack: z.array(z.string()).optional(),
  guidelines: z.string().optional(),
  userPrompt: z.string().optional(),
});

export const refinePlanSchema = z.object({ userPrompt: z.string() });

export const planContentSchema = z.object({ content: z.string() });

export const updateSectionSchema = z.object({
  content: z.string(),
  items: z.array(z.string()),
});

export const regeneratePhaseSchema = z.object({ userPrompt: z.string().optional() });

export const phaseNumberSchema = z.coerce.number().int();
