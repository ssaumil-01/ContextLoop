import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import { PublicOnly, RequireAuth } from '@/components/routing/guards';
import { PlatformLayout } from '@/components/layout/platform-layout';
import { PageLoading } from '@/components/shared/page-loading';

// Each page is its own chunk, downloaded when first opened (the app used to be one 2 MB file).
const LandingPage = lazy(() => import('@/pages/landing'));
const LoginPage = lazy(() => import('@/pages/sign-in'));
const SignUpPage = lazy(() => import('@/pages/sign-up'));
const ProjectsDashboardPage = lazy(() => import('@/pages/dashboard'));
const RoadmapPage = lazy(() => import('@/pages/roadmap'));
const InviteAcceptPage = lazy(() => import('@/pages/invite'));
const NotFoundPage = lazy(() => import('@/pages/not-found'));
import {
  AgentPage,
  BoardPage,
  ChatPage,
  CodePage,
  InsightPage,
  ProjectSettingsPage,
} from '@/pages/project-pages';

export function App() {
  return (
    <Suspense fallback={<PageLoading fullScreen />}>
    <Routes>
      {/* Middleware matched path prefixes, so unknown sub-paths get the same redirect before the 404. */}
      <Route element={<PublicOnly />}>
        <Route path="/" element={<LandingPage />} />
        <Route path="/sign-in" element={<LoginPage />} />
        <Route path="/sign-up" element={<SignUpPage />} />
        <Route path="/sign-in/*" element={<NotFoundPage />} />
        <Route path="/sign-up/*" element={<NotFoundPage />} />
      </Route>

      <Route element={<RequireAuth />}>
        <Route element={<PlatformLayout />}>
          <Route path="/dashboard" element={<ProjectsDashboardPage />} />
          <Route path="/projects/:projectId/board" element={<BoardPage />} />
          <Route path="/projects/:projectId/roadmap" element={<RoadmapPage />} />
          <Route path="/projects/:projectId/chat" element={<ChatPage />} />
          <Route path="/projects/:projectId/agent" element={<AgentPage />} />
          <Route path="/projects/:projectId/insight" element={<InsightPage />} />
          <Route path="/projects/:projectId/code" element={<CodePage />} />
          <Route path="/projects/:projectId/settings" element={<ProjectSettingsPage />} />
        </Route>
        <Route path="/dashboard/*" element={<NotFoundPage />} />
        <Route path="/projects/*" element={<NotFoundPage />} />
      </Route>

      <Route path="/invite/:token" element={<InviteAcceptPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
    </Suspense>
  );
}
