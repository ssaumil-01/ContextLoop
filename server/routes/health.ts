import { Router } from 'express';

export const healthRouter = Router();

// Plain JSON (external monitors), no session or database access.
healthRouter.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});
