import { z } from 'zod';

export const selectRepoSchema = z.object({ owner: z.string().min(1), name: z.string().min(1) });

export const reviewMatchSchema = z.object({ decision: z.enum(['approve', 'reject']) });

export const fileQuerySchema = z.object({ path: z.string().min(1) });
