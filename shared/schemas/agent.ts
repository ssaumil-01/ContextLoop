import { z } from 'zod';
import { taskPriority } from './common';

export const generateTasksSchema = z.object({
  requirement: z.string(),
  techStack: z.array(z.string()).optional(),
  architecturalGuidelines: z.string().optional(),
});

export const generatedTaskSchema = z.object({
  title: z.string(),
  description: z.string(),
  priority: taskPriority,
  estimatedHours: z.number().optional(),
  storyPoints: z.number().optional(),
  tags: z.array(z.string()).optional(),
  dependsOnTaskIndices: z.array(z.number().int()).optional(),
  generationIndex: z.number().int().optional(),
});

export const acceptTasksSchema = z.object({ tasks: z.array(generatedTaskSchema) });
