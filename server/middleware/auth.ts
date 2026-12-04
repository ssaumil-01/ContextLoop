import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { createClient } from '@/lib/supabase/server';
import { getRequestContext } from '@/lib/request-context';
import { getMembership, hasRole } from '@/core/auth';
import type { MemberRole } from '@/core/db/schema';
import { sendApi } from '@/lib/http';

// Same messages the actions throw (core/auth).
const UNAUTHORIZED = 'Unauthorized: Please sign in to continue.';
const FORBIDDEN = 'Forbidden: insufficient project permissions.';

/**
 * Validates the Supabase session with getUser()
 * (refreshing the auth cookie when needed) and remembers the user for the guards.
 */
export async function supabaseSession(_req: Request, _res: Response, next: NextFunction) {
  const ctx = getRequestContext()!;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  ctx.user = user ? { id: user.id, email: user.email! } : null;
  next();
}

export const requireAuth: RequestHandler = (_req, res, next) => {
  if (!getRequestContext()?.user) return sendApi(res, 401, { success: false, error: UNAUTHORIZED });
  next();
};

/** Minimum project role on :projectId. The action still runs its own requireRole(). */
export function requireRole(min: MemberRole): RequestHandler {
  return async (req, res, next) => {
    const user = getRequestContext()?.user;
    if (!user) return sendApi(res, 401, { success: false, error: UNAUTHORIZED });
    const role = await getMembership(user.id, String(req.params.projectId));
    if (!hasRole(role, min)) return sendApi(res, 403, { success: false, error: FORBIDDEN });
    next();
  };
}
