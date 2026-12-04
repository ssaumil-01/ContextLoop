import { z } from 'zod';
import { taskPriority, taskStatus } from './common';

export const createTaskSchema = z.object({
  title: z.string(),
  description: z.string().optional(),
  status: taskStatus,
  priority: taskPriority,
  assigneeId: z.string().optional(),
});

export const updateTaskSchema = createTaskSchema.partial();

export const moveTaskSchema = z.object({ status: taskStatus });

export const dependencySchema = z.object({
  taskId: z.string().min(1),
  dependsOnTaskId: z.string().min(1),
});
