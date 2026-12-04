import { randomBytes } from 'crypto';
import { Router } from 'express';
import { eq } from 'drizzle-orm';
import { handle, parse, publicOrigin } from '@/lib/http';
import { getRequestContext } from '@/lib/request-context';
import { requireRole } from '@/middleware/auth';
import { getAuthUser, getMembership, hasRole } from '@/core/auth';
import { db } from '@/core/db/client';
import { githubConnections } from '@/core/db/schema';
import * as github from '@/modules/github/actions';
import { buildAuthorizeUrl, exchangeCodeForToken } from '@/modules/github/lib/oauth';
import { createOctokit } from '@/modules/github/lib/octokit';
import { fileQuerySchema, reviewMatchSchema, selectRepoSchema } from '@shared/schemas/github';

export const githubRouter = Router();
const base = '/api/projects/:projectId/github';

githubRouter.get(base, requireRole('member'), handle((req) => github.getConnectionStatus(req.params.projectId)));
githubRouter.delete(base, requireRole('admin'), handle((req) => github.disconnectGithub(req.params.projectId)));
githubRouter.get(`${base}/repos`, requireRole('member'), handle((req) => github.listUserRepos(req.params.projectId)));
githubRouter.post(
  `${base}/repo`,
  requireRole('admin'),
  handle((req) => {
    const { owner, name } = parse(selectRepoSchema, req.body);
    return github.selectRepo(req.params.projectId, owner, name);
  }),
);
githubRouter.post(`${base}/reindex`, requireRole('admin'), handle((req) => github.triggerReindex(req.params.projectId)));
githubRouter.get(`${base}/jobs`, requireRole('member'), handle((req) => github.getIndexingJobHistory(req.params.projectId)));
// The action re-checks the role on the job's own project.
githubRouter.post(`${base}/jobs/:jobId/retry`, requireRole('admin'), handle((req) => github.retryIndexingJob(req.params.jobId)));
githubRouter.get(`${base}/matches`, requireRole('member'), handle((req) => github.getPendingTaskMatches(req.params.projectId)));
githubRouter.post(
  `${base}/matches/:matchId`,
  requireRole('admin'),
  handle((req) =>
    github.reviewTaskMatch({
      projectId: req.params.projectId,
      matchId: req.params.matchId,
      decision: parse(reviewMatchSchema, req.body).decision,
    }),
  ),
);
githubRouter.get(`${base}/tree`, requireRole('member'), handle((req) => github.getFileTree(req.params.projectId)));
githubRouter.get(
  `${base}/file`,
  requireRole('member'),
  handle((req) => github.getFileContent(req.params.projectId, parse(fileQuerySchema, req.query).path)),
);

// ── OAuth (URLs registered with GitHub) ──

const oauthCookie = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  path: '/',
  maxAge: 600 * 1000, // 10 minutes (Express uses milliseconds)
};

// Same role as the other connection changes (disconnect, select repo, reindex).
const isProjectAdmin = async (userId: string, projectId: string) =>
  hasRole(await getMembership(userId, projectId), 'admin');
const FORBIDDEN = 'Forbidden: insufficient project permissions.';

githubRouter.get('/api/auth/github/start', async (req, res) => {
  let user;
  try {
    user = await getAuthUser();
  } catch {
    return res.redirect(307, `${publicOrigin(req)}/sign-in`);
  }

  const projectId = typeof req.query.projectId === 'string' ? req.query.projectId : '';
  if (!projectId) {
    return res.status(400).json({ error: 'projectId is required' });
  }
  if (!(await isProjectAdmin(user.id, projectId))) {
    return res.status(403).json({ error: FORBIDDEN });
  }

  const state = randomBytes(16).toString('hex');
  const authorizeUrl = buildAuthorizeUrl(state);

  res.cookie('gh_oauth_state', state, oauthCookie);
  res.cookie('gh_oauth_project', projectId, oauthCookie);
  res.redirect(307, authorizeUrl);
});

githubRouter.get('/api/auth/github/callback', async (req, res) => {
  const origin = publicOrigin(req);
  let user;
  try {
    user = await getAuthUser();
  } catch {
    return res.redirect(307, `${origin}/sign-in`);
  }

  const code = typeof req.query.code === 'string' ? req.query.code : '';
  const state = typeof req.query.state === 'string' ? req.query.state : '';
  if (!code || !state) {
    return res.status(400).json({ error: 'Missing code or state' });
  }

  const cookies = getRequestContext()!.cookies;
  const expectedState = cookies.get('gh_oauth_state');
  const projectId = cookies.get('gh_oauth_project');

  if (!expectedState || expectedState !== state) {
    return res.status(400).json({ error: 'Invalid OAuth state' });
  }
  if (!projectId) {
    return res.status(400).json({ error: 'Missing project context' });
  }
  if (!(await isProjectAdmin(user.id, projectId))) {
    return res.status(403).json({ error: FORBIDDEN });
  }

  let accessToken: string;
  try {
    accessToken = await exchangeCodeForToken(code);
  } catch (err) {
    console.error('GitHub token exchange failed:', err);
    return res.redirect(307, `${origin}/projects/${projectId}/settings?github=error`);
  }

  const octokit = createOctokit(accessToken);
  const userRes = await octokit.users.getAuthenticated();
  const githubLogin = userRes.data.login;

  // Upsert connection
  const [existing] = await db.select().from(githubConnections).where(eq(githubConnections.projectId, projectId));

  if (existing) {
    await db
      .update(githubConnections)
      .set({ userId: user.id, accessToken, githubUserLogin: githubLogin, updatedAt: new Date() })
      .where(eq(githubConnections.projectId, projectId));
  } else {
    await db.insert(githubConnections).values({
      id: crypto.randomUUID(),
      projectId,
      userId: user.id,
      githubUserLogin: githubLogin,
      accessToken,
    });
  }

  res.clearCookie('gh_oauth_state', { path: '/' });
  res.clearCookie('gh_oauth_project', { path: '/' });
  res.redirect(307, `${origin}/projects/${projectId}/settings?github=connected`);
});
