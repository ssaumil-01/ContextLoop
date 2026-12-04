import { createHmac } from 'node:crypto';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({
  connection: [] as unknown[],
  delivery: [] as unknown[],
  enqueue: vi.fn(async (..._args: unknown[]) => {}),
  updateIndexingJob: vi.fn(async (..._args: unknown[]) => {}),
}));

vi.mock('@/core/db/client', async () => {
  const { fakeDb } = await import('../test/fake-db');
  return { db: fakeDb({ select: () => state.connection, insert: () => state.delivery }) };
});
vi.mock('@/lib/supabase/server', () => ({
  createClient: async () => ({ auth: { getUser: async () => ({ data: { user: null }, error: null }) } }),
}));
vi.mock('@/core/db/queries', () => ({
  createIndexingJob: vi.fn(async () => ({ id: 'job-1' })),
  updateIndexingJob: state.updateIndexingJob,
}));
vi.mock('@/modules/github/queue', () => ({ enqueueGitHubPush: state.enqueue }));

const { startApp } = await import('../test/helpers');

const SECRET = 'test-webhook-secret';
let app: Awaited<ReturnType<typeof startApp>>;
beforeAll(async () => {
  app = await startApp();
});
afterAll(() => app.close());
beforeEach(() => {
  process.env.GITHUB_WEBHOOK_SECRET = SECRET;
  state.connection = [{ projectId: 'p1', userId: 'u1' }];
  state.delivery = [{ deliveryId: 'd1' }];
  state.enqueue.mockReset();
  state.updateIndexingJob.mockClear();
});

const sign = (body: string, secret = SECRET) => 'sha256=' + createHmac('sha256', secret).update(body).digest('hex');

// Spacing, key order and non-ASCII text that JSON.stringify(JSON.parse(x)) would not reproduce:
// the signature only matches if the route hashes the exact bytes GitHub sent.
const pushBody =
  '{ "repository": {"full_name":"acme/repo"},\n  "head_commit": {"id":"abc","message":"fix café ✓"},' +
  ' "commits": [ {"id":"abc","message":"fix café ✓","added":["a.ts"],"modified":["b.ts"]} ] }';

function deliver(body: string, headers: Record<string, string>) {
  return fetch(`${app.url}/api/webhooks/github`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-github-delivery': 'd1', ...headers },
    body,
  });
}

describe('POST /api/webhooks/github', () => {
  it('500 when the webhook secret is not configured', async () => {
    delete process.env.GITHUB_WEBHOOK_SECRET;
    const res = await deliver(pushBody, { 'x-github-event': 'push', 'x-hub-signature-256': sign(pushBody) });
    expect(res.status).toBe(500);
  });

  it('401 on a missing or wrong signature', async () => {
    expect((await deliver(pushBody, { 'x-github-event': 'push' })).status).toBe(401);
    const wrong = await deliver(pushBody, { 'x-github-event': 'push', 'x-hub-signature-256': sign(pushBody, 'other') });
    expect(wrong.status).toBe(401);
    expect(await wrong.json()).toEqual({ error: 'Invalid signature' });
  });

  it('401 when the body was re-serialized (signature is over the raw bytes)', async () => {
    const reserialized = JSON.stringify(JSON.parse(pushBody));
    const res = await deliver(reserialized, { 'x-github-event': 'push', 'x-hub-signature-256': sign(pushBody) });
    expect(res.status).toBe(401);
  });

  it('answers ping', async () => {
    const body = '{"zen":"Keep it logically awesome."}';
    const res = await deliver(body, { 'x-github-event': 'ping', 'x-hub-signature-256': sign(body) });
    expect(await res.json()).toEqual({ ok: true, pong: true });
  });

  it('queues a signed push and returns the commit count', async () => {
    const res = await deliver(pushBody, { 'x-github-event': 'push', 'x-hub-signature-256': sign(pushBody) });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, queued: true, commits: 1 });
    expect(state.enqueue).toHaveBeenCalledWith(
      expect.objectContaining({ kind: 'push', projectId: 'p1', indexingJobId: 'job-1', deliveryId: 'd1', ownerUserId: 'u1' }),
    );
  });

  it('ignores pushes for unknown repositories', async () => {
    state.connection = [];
    const res = await deliver(pushBody, { 'x-github-event': 'push', 'x-hub-signature-256': sign(pushBody) });
    expect(await res.json()).toEqual({ ok: true, ignored: 'unknown repo' });
  });

  it('acknowledges a duplicate delivery without queueing again', async () => {
    state.delivery = []; // onConflictDoNothing returned no row
    const res = await deliver(pushBody, { 'x-github-event': 'push', 'x-hub-signature-256': sign(pushBody) });
    expect(await res.json()).toEqual({ ok: true, duplicate: true });
    expect(state.enqueue).not.toHaveBeenCalled();
  });

  it('503 and marks the job failed when the queue is unavailable', async () => {
    state.enqueue.mockRejectedValueOnce(new Error('Redis down'));
    const res = await deliver(pushBody, { 'x-github-event': 'push', 'x-hub-signature-256': sign(pushBody) });
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ error: 'Queue unavailable' });
    expect(state.updateIndexingJob).toHaveBeenCalledWith('job-1', expect.objectContaining({ status: 'failed', errorMessage: 'Redis down' }));
  });
});
