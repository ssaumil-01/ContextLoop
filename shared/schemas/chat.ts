import { z } from 'zod';

export const sendChatMessageSchema = z.object({ message: z.string() });
