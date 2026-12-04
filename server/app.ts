import path from 'node:path';
import fs from 'node:fs';
import express, { type Router } from 'express';
import { requestContext } from '@/lib/request-context';
import { errorHandler, sendApi } from '@/lib/http';
import { supabaseSession } from '@/middleware/auth';
import { healthRouter } from '@/routes/health';
import { apiRouters, rawBodyRouters } from '@/routes';

const CLIENT_DIST = path.resolve(__dirname, '../client/dist');

export function createApp(options: { serveClient?: boolean } = {}) {
  const app = express();
  app.disable('x-powered-by');
  // Behind the Vite dev proxy (and any production proxy) use X-Forwarded-* for protocol/IP.
  app.set('trust proxy', 'loopback');

  app.use(healthRouter);

  // Routes that need the exact raw bytes (GitHub webhook signature) go before express.json().
  for (const router of rawBodyRouters) app.use(router);

  app.use(express.json({ limit: '2mb' })); // same as serverActions.bodySizeLimit
  app.use(requestContext);
  app.use(['/api', '/auth'], supabaseSession);
  for (const router of apiRouters as Router[]) app.use(router);

  app.use('/api', (_req, res) => sendApi(res, 404, { success: false, error: 'Not found' }));

  if (options.serveClient && fs.existsSync(path.join(CLIENT_DIST, 'index.html'))) {
    app.use(express.static(CLIENT_DIST, { index: false }));
    // SPA fallback: React Router handles every other GET.
    app.get('/{*splat}', (_req, res) => res.sendFile(path.join(CLIENT_DIST, 'index.html')));
  }

  app.use(errorHandler);
  return app;
}
