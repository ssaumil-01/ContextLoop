import { useParams } from 'react-router-dom';
import { AnimatedPage } from '@/components/layout/animated-page';
import { AgentContainer } from '@/modules/agent/components/agent-container';
import { Board } from '@/modules/kanban/components/board';
import { ChatContainer } from '@/modules/chat/components/chat-container';
import { CodeBrowser } from '@/modules/github/components/code-browser';
import { DashboardContainer } from '@/modules/insight/components/dashboard-container';
import { GithubSettingsSection } from '@/modules/github/components/github-settings-section';
import { MembersSection } from '@/modules/invites/components/members-section';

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
