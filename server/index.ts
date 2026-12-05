import './env';
import { createApp } from './app';

const isProduction = process.env.NODE_ENV === 'production';
// Dev: Vite owns the public port 3000 and proxies /api here. Production: Express is the public origin.
const port = Number(process.env.PORT || (isProduction ? 3000 : 3001));

const server = createApp({ serveClient: isProduction }).listen(port, () => {
  console.log(`ContextLoop API listening on http://localhost:${port} (${isProduction ? 'production' : 'development'})`);
});

// Architect generation and AI roadmap calls run inside the request; never cut them off.
server.requestTimeout = 0;
server.timeout = 0;
