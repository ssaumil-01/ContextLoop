import { Suspense, useEffect } from 'react';
import { matchPath, useLocation, useOutlet } from 'react-router-dom';
import { AnimatePresence, m } from 'framer-motion';
import { Sidebar } from '@/components/layout/sidebar';
import { Header } from '@/components/layout/header';
import { useUIStore } from '@/stores/ui-store';
import { useProjectsStore } from '@/stores/projects-store';
import { cn } from '@/lib/utils';
import { PageLoading } from '@/components/shared/page-loading';

export function PlatformLayout() {
  const { sidebarOpen } = useUIStore();
  const { pathname } = useLocation();
  // useOutlet (not <Outlet/>) freezes the outgoing page while AnimatePresence plays its exit.
  const outlet = useOutlet();

  // The URL decides the open project, so a deep link (or a fresh browser) selects it too.
  const urlProjectId = matchPath('/projects/:projectId/*', pathname)?.params.projectId;
  const setCurrentProject = useProjectsStore((s) => s.setCurrentProject);
  useEffect(() => {
    if (urlProjectId) setCurrentProject(urlProjectId);
  }, [urlProjectId, setCurrentProject]);

  return (
    <div className="relative flex h-screen overflow-hidden">
      {/* Sidebar Navigation */}
      <Sidebar />

      {/* Main Content Area */}
      <div
        className={cn(
          'relative flex min-w-0 flex-1 flex-col overflow-hidden transition-[margin] duration-300',
          sidebarOpen ? 'ml-72' : 'ml-0'
        )}
      >
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(900px_circle_at_6%_-8%,hsl(var(--primary)/0.14),transparent_40%),radial-gradient(700px_circle_at_95%_0%,hsl(var(--accent)/0.22),transparent_45%)]" />

        {/* Header */}
        <Header />

        {/* Page Content */}
        <AnimatePresence mode="wait" initial={false}>
          <m.main
            key={pathname}
            initial={{ opacity: 0, y: 14, filter: 'blur(5px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: -8, filter: 'blur(5px)' }}
            transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
            className="relative flex-1 overflow-auto soft-scrollbar"
          >
            {/* Pages load on first visit; sidebar and header stay while they do. */}
            <Suspense fallback={<PageLoading />}>{outlet}</Suspense>
          </m.main>
        </AnimatePresence>
      </div>
    </div>
  );
}
