import { useQuery } from '@tanstack/react-query';
import type * as Auth from '@server/modules/auth/actions';
import type * as User from '@server/modules/auth/user-actions';
import { api, type ActionResult } from '@/lib/api';
import { sessionKey } from '@/lib/query-client';

type AuthResult = ActionResult<typeof Auth.login>;

export const signIn = (input: { email: string; password: string; next?: string }) =>
  api<AuthResult>('POST', '/api/auth/sign-in', input);

export const signUp = (input: { name: string; email: string; password: string; next?: string }) =>
  api<AuthResult>('POST', '/api/auth/sign-up', input);

export const signInWithGoogle = (input: { next?: string }) => api<AuthResult>('POST', '/api/auth/google', input);

export const getCurrentUser = () =>
  api<{ success: boolean; data?: ActionResult<typeof User.getCurrentUser>; error?: string }>('GET', '/api/auth/me');

export const signOut = () => api('POST', '/api/auth/sign-out');

/** Signed-in user (or null). Shared by the route guards and the user menu. */
export function useSession() {
  return useQuery({
    queryKey: sessionKey,
    queryFn: async () => {
      const result = await getCurrentUser();
      return result.success ? (result.data ?? null) : null;
    },
  });
}
