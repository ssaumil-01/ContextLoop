import express, { Router } from 'express';
import { eq } from 'drizzle-orm';
import { db } from '@/core/db/client';
import { githubConnections, githubWebhookEvents } from '@/core/db/schema';
import { verifyWebhookSignature } from '@/modules/github/lib/webhook-verify';
import { createIndexingJob, updateIndexingJob } from '@/core/db/queries';
import { enqueueGitHubPush } from '@/modules/github/queue';

type PushCommit = {
  id: string;
  message: string;
  added?: string[];
  modified?: string[];
  removed?: string[];
};

type PushPayload = {
  repository?: { full_name?: string };
  commits?: PushCommit[];
  head_commit?: PushCommit;
};

export const webhooksRouter = Router();

// Raw bytes are required for the HMAC signature; 25 MB is GitHub's maximum payload size.
webhooksRouter.post('/api/webhooks/github', express.raw({ type: '*/*', limit: '25mb' }), async (req, res) => {
  const secret = process.env.GITHUB_WEBHOOK_SECRET;
  if (!secret) {
    return res.status(500).json({ error: 'Webhook not configured' });
  }

  const rawBody = Buffer.isBuffer(req.body) ? req.body.toString('utf8') : '';
  const signature = req.get('x-hub-signature-256') ?? null;
  if (!verifyWebhookSignature(rawBody, signature, secret)) {
    return res.status(401).json({ error: 'Invalid signature' });
  }

  const event = req.get('x-github-event');
  const deliveryId = req.get('x-github-delivery');
  if (event === 'ping') {
    return res.json({ ok: true, pong: true });
  }
  if (event !== 'push') {
    return res.json({ ok: true, ignored: event ?? null });
  }

  let payload: PushPayload;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return res.status(400).json({ error: 'Invalid JSON' });
  }

  const repoFullName = payload.repository?.full_name;
  if (!repoFullName) {
    return res.json({ ok: true, ignored: 'no repository' });
  }

  const [conn] = await db.select().from(githubConnections).where(eq(githubConnections.repoFullName, repoFullName));

  if (!conn) {
    return res.json({ ok: true, ignored: 'unknown repo' });
  }

  if (!deliveryId) {
    return res.status(400).json({ error: 'Missing delivery ID' });
  }

  const [delivery] = await db
    .insert(githubWebhookEvents)
    .values({
      deliveryId,
      projectId: conn.projectId,
      repository: repoFullName,
      eventType: event,
      commitSha: payload.head_commit?.id ?? null,
      status: 'processing',
    })
    .onConflictDoNothing()
    .returning();

  if (!delivery) {
    return res.json({ ok: true, duplicate: true });
  }

  const projectId = conn.projectId;
  const ownerUserId = conn.userId;
  const commits = payload.commits || [];
  const indexingJob = await createIndexingJob({
    projectId,
    jobType: 'github_push',
    commitSha: payload.head_commit?.id,
    totalFiles: commits.reduce(
      (total, commit) =>
        total + (commit.added?.length ?? 0) + (commit.modified?.length ?? 0) + (commit.removed?.length ?? 0),
      0,
    ),
  });

  try {
    await enqueueGitHubPush({
      kind: 'push',
      projectId,
      indexingJobId: indexingJob.id,
      deliveryId,
      commits,
      ownerUserId,
    });
  } catch (error) {
    await updateIndexingJob(indexingJob.id, {
      status: 'failed',
      errorMessage: error instanceof Error ? error.message : 'Failed to queue webhook job',
      completedAt: new Date(),
    });
    await db
      .update(githubWebhookEvents)
      .set({
        status: 'failed',
        errorMessage: error instanceof Error ? error.message : 'Failed to queue webhook job',
        processedAt: new Date(),
      })
      .where(eq(githubWebhookEvents.deliveryId, deliveryId));

    return res.status(503).json({ error: 'Queue unavailable' });
  }

  res.json({ ok: true, queued: true, commits: commits.length });
});
