// Imported first by server/index.ts: core/db/client.ts throws at import time without DATABASE_URL.
import 'dotenv/config';

if (process.argv.includes('--production')) (process.env as Record<string, string>).NODE_ENV = 'production';
