import path from 'node:path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig(({ mode }) => {
  const rootDir = path.resolve(__dirname, '..');
  const env = loadEnv(mode, rootDir, '');
  // Express dev port (server/index.ts uses the same default).
  const api = `http://127.0.0.1:${env.PORT || 3001}`;
  // changeOrigin: false keeps Host = localhost:3000, so Express builds redirects and cookies
  // for the public origin. No proxy timeout is set: Architect generation can run for minutes.
  const proxy = { target: api, changeOrigin: false, xfwd: true };

  return {
    root: __dirname,
    envDir: rootDir, // the repo-root .env
    envPrefix: 'VITE_', // only VITE_* variables reach the browser bundle
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@/types': path.resolve(rootDir, 'shared/types/index.ts'),
        '@shared': path.resolve(rootDir, 'shared'),
        '@': path.resolve(__dirname, 'src'),
      },
    },
    server: {
      port: 3000,
      strictPort: true, // OAuth redirect URLs are registered for localhost:3000
      proxy: { '/api': proxy, '/auth/callback': proxy },
    },
    build: {
      outDir: 'dist',
      emptyOutDir: true,
      rollupOptions: {
        // React rarely changes: its own chunk stays cached in browsers across app releases.
        output: { manualChunks: { react: ['react', 'react-dom', 'react-dom/client', 'react-router', 'react-router-dom'] } },
      },
    },
  };
});
