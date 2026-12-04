import { z } from 'zod';
import { dateRange } from './common';

export const dateRangeQuerySchema = z.object({ range: dateRange });

export const recordEvaluationSchema = z.object({
  featureType: z.string(),
  sourceId: z.string().optional(),
  inputText: z.string(),
  expectedOutput: z.string().optional(),
  actualOutput: z.string(),
  groundingScore: z.number().optional(),
  relevanceScore: z.number().optional(),
  accepted: z.boolean().optional(),
  latencyMs: z.number().optional(),
  model: z.string().optional(),
  notes: z.string().optional(),
});

export const evaluationHistoryQuerySchema = z.object({ featureType: z.string().optional() });
