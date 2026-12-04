import type * as Github from '@server/modules/github/actions';
import { api, qs, type ActionResult } from '@/lib/api';

export type { RepoSummary, FileTreeNode, ConnectionStatus } from '@server/modules/github/actions';

const base = (projectId: string) => `/api/projects/${projectId}/github`;

export const getConnectionStatus = (projectId: string) =>
  api<ActionResult<typeof Github.getConnectionStatus>>('GET', base(projectId));
export const listUserRepos = (projectId: string) =>
  api<ActionResult<typeof Github.listUserRepos>>('GET', `${base(projectId)}/repos`);
export const selectRepo = (projectId: string, owner: string, name: string) =>
  api<ActionResult<typeof Github.selectRepo>>('POST', `${base(projectId)}/repo`, { owner, name });
export const disconnectGithub = (projectId: string) =>
  api<ActionResult<typeof Github.disconnectGithub>>('DELETE', base(projectId));
export const triggerReindex = (projectId: string) =>
  api<ActionResult<typeof Github.triggerReindex>>('POST', `${base(projectId)}/reindex`);
export const getIndexingJobHistory = (projectId: string) =>
  api<ActionResult<typeof Github.getIndexingJobHistory>>('GET', `${base(projectId)}/jobs`);
// The old action only needed the job id; the URL now also carries its project.
export const retryIndexingJob = (projectId: string, jobId: string) =>
  api<ActionResult<typeof Github.retryIndexingJob>>('POST', `${base(projectId)}/jobs/${jobId}/retry`);
export const getPendingTaskMatches = (projectId: string) =>
  api<ActionResult<typeof Github.getPendingTaskMatches>>('GET', `${base(projectId)}/matches`);
export const reviewTaskMatch = ({ projectId, matchId, decision }: Parameters<typeof Github.reviewTaskMatch>[0]) =>
  api<ActionResult<typeof Github.reviewTaskMatch>>('POST', `${base(projectId)}/matches/${matchId}`, { decision });
export const getFileTree = (projectId: string) =>
  api<ActionResult<typeof Github.getFileTree>>('GET', `${base(projectId)}/tree`);
export const getFileContent = (projectId: string, filepath: string) =>
  api<ActionResult<typeof Github.getFileContent>>('GET', `${base(projectId)}/file${qs({ path: filepath })}`);
