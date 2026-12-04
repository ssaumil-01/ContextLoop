import { defineConfig } from 'vitest/config';
import path from 'node:path';

export default defineConfig({
  resolve: {
    // Mirrors the server tsconfig paths ("@/types" → shared, "@/*" → server).
    alias: [
      { find: /^@shared\//, replacement: path.resolve(__dirname, './shared') + '/' },
      { find: /^@\/types$/, replacement: path.resolve(__dirname, './shared/types/index.ts') },
      { find: /^@\//, replacement: path.resolve(__dirname, './server') + '/' },
    ],
  },
  test: {
    environment: 'node',
  },
});
