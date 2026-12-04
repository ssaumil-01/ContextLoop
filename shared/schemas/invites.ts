import { z } from 'zod';
import { memberRole } from './common';

export const createInviteSchema = z.object({
  email: z.string(),
  role: memberRole.optional(),
});
