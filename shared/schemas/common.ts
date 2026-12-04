import { z } from 'zod';

// Mirrors the pgEnums in server/core/db/schema.ts.
export const taskStatus = z.enum(['backlog', 'todo', 'in_progress', 'done']);
export const taskPriority = z.enum(['low', 'medium', 'high']);
export const memberRole = z.enum(['owner', 'admin', 'member']);
export const dateRange = z.enum(['7d', '30d', '90d', 'all']);
