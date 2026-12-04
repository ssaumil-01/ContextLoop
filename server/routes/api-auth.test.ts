import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { MemberRole } from '@/core/db/schema';

const state = vi.hoisted(() => ({
  user: null as { id: string; email: string } | null,
  role: null as MemberRole | null,
}));

vi.mock('@/core/db/client', () => ({ db: {} }));
vi.mock('@/lib/supabase/server', () => ({
  createClient: async () => ({ auth: { getUser: async () => ({ data: { user: state.user }, error: null }) } }),
}));
vi.mock('@/core/auth', async (importActual) => ({
  ...(await importActual<typeof import('@/core/auth')>()),
  getMembership: vi.fn(async () => state.role),
}));
vi.mock('@/modules/projects/actions', () => ({
  getProjects: vi.fn(async () => ({ success: true, data: [{ id: 'p1', createdAt: new Date('2024-05-01T10:00:00Z') }] })),
  deleteProjectAction: vi.fn(async () => ({ success: true })),
  updateProjectAction: vi.fn(async () => ({ success: true })),
}));
vi.mock('@/modules/kanban/actions', () => ({
  getTasks: vi.fn(async () => ({ success: true, data: [] })),
  createTask: vi.fn(async () => ({ success: true })),
  deleteTask: vi.fn(async () => ({ success: true })),
  updateTask: vi.fn(async () => ({ success: false, error: 'Failed to update task' })),
}));
vi.mock('@/modules/invites/actions', () => ({
  getMyRoleAction: vi.fn(async () => ({ success: true, data: null })),
  createInviteAction: vi.fn(async () => ({ success: true })),
}));
vi.mock('@/modules/invites/invite-page', () => ({
  lookupInvite: vi.fn(async () => ({ success: true, data: { state: 'not_found' } })),
  acceptInvite: vi.fn(async () => ({ success: true, data: { state: 'accepted', projectId: 'p1' } })),
}));

const { startApp, call } = await import('../test/helpers');
const kanban = await import('@/modules/kanban/actions');

let app: Awaited<ReturnType<typeof startApp>>;
beforeAll(async () => {
  app = await startApp();
});
afterAll(() => app.close());
beforeEach(() => {
  state.user = { id: 'u1', email: 'u1@example.com' };
  state.role = null;
  vi.clearAllMocks();
});

const UNAUTHORIZED = 'Unauthorized: Please sign in to continue.';
const FORBIDDEN = 'Forbidden: insufficient project permissions.';

describe('401: not signed in', () => {
  it.each([
    ['GET', '/api/projects'],
    ['POST', '/api/projects'],
    ['GET', '/api/projects/p1/tasks'],
    ['DELETE', '/api/projects/p1'],
    ['GET', '/api/projects/p1/members/me'],
    ['POST', '/api/projects/p1/agent/generate'],
    ['GET', '/api/projects/p1/github'],
    ['POST', '/api/invites/tok/accept'],
  ])('%s %s', async (method, path) => {
    state.user = null;
    const res = await call(app.url + path, method, method === 'GET' ? undefined : {});
    expect(res.status).toBe(401);
    expect(res.body).toEqual({ success: false, error: UNAUTHORIZED });
  });
});

describe('403: role too low', () => {
  it.each<[MemberRole | null, string, string]>([
    [null, 'GET', '/api/projects/p1/tasks'], // not a member
    ['member', 'DELETE', '/api/projects/p1/tasks/t1'], // admin route
    ['member', 'POST', '/api/projects/p1/invitations'], // admin route
    ['member', 'DELETE', '/api/projects/p1/chat/messages'], // admin route
    ['member', 'POST', '/api/projects/p1/github/reindex'], // admin route
    ['admin', 'DELETE', '/api/projects/p1'], // owner route
  ])('role %s on %s %s', async (role, method, path) => {
    state.role = role;
    const res = await call(app.url + path, method, method === 'GET' ? undefined : {});
    expect(res.status).toBe(403);
    expect(res.body).toEqual({ success: false, error: FORBIDDEN });
  });
});

describe('allowed', () => {
  it('admin can delete a task; params reach the action', async () => {
    state.role = 'admin';
    const res = await call(`${app.url}/api/projects/p1/tasks/t1`, 'DELETE');
    expect(res.status).toBe(200);
    expect(kanban.deleteTask).toHaveBeenCalledWith('t1', 'p1');
  });

  it('owner passes an admin route (roles are ranked)', async () => {
    state.role = 'owner';
    expect((await call(`${app.url}/api/projects/p1/tasks/t1`, 'DELETE')).status).toBe(200);
  });

  it('my-role needs sign-in only, not membership', async () => {
    const res = await call(`${app.url}/api/projects/p1/members/me`, 'GET');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ success: true, data: null });
  });

  it('invite lookup works signed out', async () => {
    state.user = null;
    expect((await call(`${app.url}/api/invites/tok`, 'GET')).status).toBe(200);
  });

  it('dates survive the trip as Date objects', async () => {
    const res = await call(`${app.url}/api/projects`, 'GET');
    const [project] = res.body.data as Array<{ createdAt: Date }>;
    expect(project.createdAt).toBeInstanceOf(Date);
    expect(project.createdAt.toISOString()).toBe('2024-05-01T10:00:00.000Z');
  });
});

describe('validation and action failures', () => {
  it('rejects a bad task status with 400 before calling the action', async () => {
    state.role = 'member';
    const res = await call(`${app.url}/api/projects/p1/tasks`, 'POST', { title: 'x', status: 'nope', priority: 'low' });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/^Invalid request: status/);
    expect(kanban.createTask).not.toHaveBeenCalled();
  });

  it('path projectId wins over a projectId in the body', async () => {
    state.role = 'member';
    await call(`${app.url}/api/projects/p1/tasks`, 'POST', {
      title: 'x',
      status: 'todo',
      priority: 'low',
      projectId: 'other',
    });
    expect(kanban.createTask).toHaveBeenCalledWith(expect.objectContaining({ projectId: 'p1' }));
  });

  it('an action returning success:false becomes 400 with its message', async () => {
    state.role = 'member';
    const res = await call(`${app.url}/api/projects/p1/tasks/t1`, 'PATCH', { title: 'y' });
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ success: false, error: 'Failed to update task' });
  });

  it('unknown API path is a JSON 404', async () => {
    expect((await call(`${app.url}/api/nope`, 'GET')).status).toBe(404);
  });

  it('health stays plain JSON', async () => {
    const res = await fetch(`${app.url}/api/health`);
    expect(await res.json()).toEqual({ status: 'ok' });
  });
});
