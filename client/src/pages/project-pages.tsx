import { lazy } from 'react';
import { useParams } from 'react-router-dom';
import { AnimatedPage } from '@/components/layout/animated-page';

// Each feature is its own chunk, so e.g. the board does not download the charts or the code highlighter.
const AgentContainer = lazy(() => import('@/modules/agent/components/agent-container').then((m) => ({ default: m.AgentContainer })));
const Board = lazy(() => import('@/modules/kanban/components/board').then((m) => ({ default: m.Board })));
const ChatContainer = lazy(() => import('@/modules/chat/components/chat-container').then((m) => ({ default: m.ChatContainer })));
const CodeBrowser = lazy(() => import('@/modules/github/components/code-browser').then((m) => ({ default: m.CodeBrowser })));
const DashboardContainer = lazy(() => import('@/modules/insight/components/dashboard-container').then((m) => ({ default: m.DashboardContainer })));
const GithubSettingsSection = lazy(() =>
  import('@/modules/github/components/github-settings-section').then((m) => ({ default: m.GithubSettingsSection })),
);
const MembersSection = lazy(() => import('@/modules/invites/components/members-section').then((m) => ({ default: m.MembersSection })));

// Thin wrappers around the feature containers, one per /projects/:projectId/<page> route.
const useProjectId = () => useParams<{ projectId: string }>().projectId!;

export function AgentPage() {
  const projectId = useProjectId();
  return (
    <AnimatedPage className="h-full">
      <div className="h-full bg-background/10">
        <AgentContainer projectId={projectId} />
      </div>
    </AnimatedPage>
  );
}

export function BoardPage() {
  const projectId = useProjectId();
  return (
    <AnimatedPage className="h-full">
      <div className="flex h-full flex-col overflow-hidden bg-background/10">
        <div className="flex-1 overflow-auto soft-scrollbar">
          <Board projectId={projectId} />
        </div>
      </div>
    </AnimatedPage>
  );
}

export function ChatPage() {
  const projectId = useProjectId();
  return (
    <AnimatedPage className="h-full">
      <div className="h-full bg-background/10">
        <ChatContainer projectId={projectId} />
      </div>
    </AnimatedPage>
  );
}

export function CodePage() {
  const projectId = useProjectId();
  return (
    <AnimatedPage className="h-full">
      <div className="h-full bg-background/10">
        <CodeBrowser projectId={projectId} />
      </div>
    </AnimatedPage>
  );
}

export function InsightPage() {
  const projectId = useProjectId();
  return (
    <AnimatedPage className="h-full">
      <div className="h-full bg-background/10">
        <DashboardContainer projectId={projectId} />
      </div>
    </AnimatedPage>
  );
}

export function ProjectSettingsPage() {
  const projectId = useProjectId();
  return (
    <AnimatedPage className="h-full">
      <div className="h-full overflow-y-auto bg-background/10 soft-scrollbar">
        <div className="mx-auto max-w-3xl space-y-6 p-6">
          <div className="space-y-1">
            <h1 className="text-3xl font-bold text-gradient">Project Settings</h1>
            <p className="text-muted-foreground">Manage integrations and project configuration</p>
          </div>
          <MembersSection projectId={projectId} />
          <GithubSettingsSection projectId={projectId} />
        </div>
      </div>
    </AnimatedPage>
  );
}
