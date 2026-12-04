import type { FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import type { ApiResponse } from '@/types';

type AuthResult = ApiResponse<{ redirectTo: string }>;

/**
 * Replaces <form formAction={serverAction}>. On success the browser does a full page load
 * to the target (like the old server redirect + revalidatePath('/', 'layout')), so the session
 * is read fresh and the signed-in guard cannot redirect to /dashboard before `next` is applied.
 * On error the server returns the same /sign-in?error=… URL as before.
 */
export function useAuthSubmit() {
  const navigate = useNavigate();

  return (call: (form: FormData) => Promise<AuthResult>) => async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = await call(new FormData(event.currentTarget));
    const to = result.data?.redirectTo;
    if (!to) return;
    if (result.success) window.location.assign(to);
    else navigate(to);
  };
}

/** Same rule as before: only a local path, never protocol-relative. */
export function safeNextParam(raw: string | null): string {
  return raw && raw.startsWith('/') && !raw.startsWith('//') ? raw : '';
}

export const field = (form: FormData, name: string) => (form.get(name) as string | null) ?? '';
