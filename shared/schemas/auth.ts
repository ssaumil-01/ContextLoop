import { z } from 'zod';

const next = z.string().optional();

export const signInSchema = z.object({ email: z.string(), password: z.string(), next });
export const signUpSchema = z.object({ name: z.string(), email: z.string(), password: z.string(), next });
export const googleSignInSchema = z.object({ next });
