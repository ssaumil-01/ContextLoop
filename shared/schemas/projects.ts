import { z } from 'zod';

export const createProjectSchema = z.object({
  name: z.string(),
  description: z.string().optional(),
});

export const updateProjectSchema = z.object({
  name: z.string().optional(),
  description: z.string().optional(),
});
