import type { NextFunction, Request, RequestHandler, Response } from 'express';
import superjson from 'superjson';
import { z, type ZodTypeAny } from 'zod';
import type { ApiResponse } from '@/types';

/** App API responses use superjson so Date values arrive as Date objects in the client. */
export function sendApi(res: Response, status: number, body: ApiResponse<unknown>) {
  res.status(status).json(superjson.serialize(body));
}

/**
 * Origin the browser used (http://localhost:3000), not Express's internal port.
 * Dev: the Vite proxy keeps the Host header. With 'trust proxy', X-Forwarded-* is honored.
 */
export function publicOrigin(req: Request): string {
  return `${req.protocol}://${req.get('host')}`;
}

export class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

/** Validate untrusted input; throws a 400 the error handler turns into ApiResponse. */
export function parse<S extends ZodTypeAny>(schema: S, value: unknown): z.infer<S> {
  const result = schema.safeParse(value);
  if (!result.success) {
    const issues = result.error.issues
      .map((issue) => `${issue.path.join('.') || 'input'}: ${issue.message}`)
      .join('; ');
    throw new HttpError(400, `Invalid request: ${issues}`);
  }
  return result.data;
}

/**
 * Wrap an action call. The actions catch their own errors and return
 * { success: false, error }, so a failed result becomes HTTP 400.
 */
// Routes here use named params only (no wildcards), so every param is a string.
export function handle(
  fn: (req: Request<Record<string, string>>) => Promise<ApiResponse<unknown>>,
): RequestHandler<Record<string, string>> {
  return async (req, res) => {
    const result = await fn(req);
    sendApi(res, result.success ? 200 : 400, result);
  };
}

export function errorHandler(error: unknown, _req: Request, res: Response, next: NextFunction) {
  if (res.headersSent) return next(error);
  if (error instanceof HttpError) {
    return sendApi(res, error.status, { success: false, error: error.message });
  }
  // body-parser errors (payload too large, malformed JSON) carry a status.
  const status = (error as { status?: number })?.status;
  if (typeof status === 'number' && status >= 400 && status < 500) {
    return sendApi(res, status, {
      success: false,
      error: status === 413 ? 'Request body too large' : 'Invalid request body',
    });
  }
  console.error('Unhandled API error:', error);
  sendApi(res, 500, { success: false, error: 'Internal server error' });
}
