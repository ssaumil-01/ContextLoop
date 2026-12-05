import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { LazyMotion } from 'framer-motion';
import { ThemeProvider } from '@/components/layout/theme-provider';
import { Toaster } from '@/components/ui/sonner';
import { queryClient } from '@/lib/query-client';
import { App } from './App';
import './globals.css';

const loadMotionFeatures = () => import('@/lib/motion-features').then((mod) => mod.default);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
        {/* strict: use the small `m` components, never the full `motion` ones (they bundle every feature). */}
        <LazyMotion features={loadMotionFeatures} strict>
          <BrowserRouter>
            <App />
          </BrowserRouter>
        </LazyMotion>
        <Toaster />
      </ThemeProvider>
    </QueryClientProvider>
  </StrictMode>,
);
