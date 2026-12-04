import { AsyncLocalStorage } from 'node:async_hooks';
import type { NextFunction, Request, Response } from 'express';
import { parseCookieHeader } from '@supabase/ssr';

/**
 * Per-request state, reachable from any code that runs inside the request
 * (actions call getAuthUser() with no arguments).
 */
export type RequestContext = {
  req: Request;
  res: Response;
  /** Cookies as the request sees them, including ones refreshed during this request. */
  cookies: Map<string, string>;
  /** Signed-in user, resolved once by the session middleware. */
  user: { id: string; email: string } | null;
};

const storage = new AsyncLocalStorage<RequestContext>();

export function getRequestContext(): RequestContext | undefined {
  return storage.getStore();
}

/** Must run after the body parsers: their stream callbacks would lose the async context. */
export function requestContext(req: Request, res: Response, next: NextFunction) {
  const cookies = new Map(
    parseCookieHeader(req.headers.cookie ?? '').map(({ name, value }) => [name, value ?? '']),
  );
  storage.run({ req, res, cookies, user: null }, next);
}
