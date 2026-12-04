import superjson from 'superjson';
import type { ApiResponse } from '@/types';
import { queryClient, sessionKey } from './query-client';

/** Result type of an API function, e.g. ActionResult<typeof Kanban.getTasks>. */
export type ActionResult<F extends (...args: never[]) => Promise<unknown>> = Awaited<ReturnType<F>>;

/**
 * The one place the client talks to Express. Responses are superjson-encoded, so
 * Date values come back as Date objects.
 * Returns the ApiResponse body for any status, so callers keep `if (result.success)`.
 * Throws only when the server cannot be reached or answers with something that is not
 * our JSON.
 */
export async function api<R extends ApiResponse<unknown>>(
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
  path: string,
  body?: unknown,
): Promise<R> {
  const res = await fetch(path, {
    method,
    credentials: 'same-origin',
    headers: body === undefined ? undefined : { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  let json: unknown;
  try {
    json = await res.json();
  } catch {
    throw new Error(`Unexpected response from ${method} ${path} (HTTP ${res.status})`);
  }

  // Session expired or signed out elsewhere: the route guard sends the user to /sign-in.
  if (res.status === 401) queryClient.setQueryData(sessionKey, null);

  return superjson.deserialize<R>(json as Parameters<typeof superjson.deserialize>[0]);
}

/** For useQuery: resolve with the data, or throw so the query enters its error state. */
export async function unwrap<T>(promise: Promise<ApiResponse<T>>): Promise<T> {
  const result = await promise;
  if (!result.success) throw new Error(result.error || 'Request failed');
  return result.data as T;
}

/** Build a query string, skipping undefined values. */
export function qs(params: Record<string, string | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) if (value !== undefined) search.set(key, value);
  const text = search.toString();
  return text ? `?${text}` : '';
}
