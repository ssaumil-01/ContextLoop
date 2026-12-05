import { beforeEach, describe, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => ({
  deleteProject: vi.fn(async () => {}),
  deleteAllTaskVectors: vi.fn(async () => {}),
  deleteAllPlanVectors: vi.fn(async () => {}),
  deleteAllCodeChunks: vi.fn(async () => {}),
  requireRole: vi.fn(async () => {}),
}));
vi.mock('@/core/auth', () => ({ getAuthUser: async () => ({ id: 'u1', email: 'u1@example.com' }), requireRole: m.requireRole }));
vi.mock('@/core/db/queries', () => ({ deleteProject: m.deleteProject }));
vi.mock('@/modules/rag/sync', () => ({ deleteAllTaskVectors: m.deleteAllTaskVectors }));
vi.mock('@/modules/rag/plan-sync', () => ({ deleteAllPlanVectors: m.deleteAllPlanVectors }));
vi.mock('@/modules/rag/code-sync', () => ({ deleteAllCodeChunks: m.deleteAllCodeChunks }));
vi.mock('@/lib/after-response', () => ({ after: (task: () => unknown) => task() }));

const { deleteProjectAction } = await import('./actions');

describe('deleteProjectAction', () => {
  beforeEach(() => vi.clearAllMocks());

  it('removes the project and its search entries (tasks, roadmap, code)', async () => {
    expect(await deleteProjectAction('p1')).toEqual({ success: true });
    expect(m.deleteProject).toHaveBeenCalledWith('p1');
    expect(m.deleteAllTaskVectors).toHaveBeenCalledWith('p1');
    expect(m.deleteAllPlanVectors).toHaveBeenCalledWith('p1');
    expect(m.deleteAllCodeChunks).toHaveBeenCalledWith('p1');
  });

  it('leaves the search entries alone when the user is not the owner', async () => {
    m.requireRole.mockRejectedValueOnce(new Error('Forbidden'));
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect((await deleteProjectAction('p1')).success).toBe(false);
    expect(m.deleteAllTaskVectors).not.toHaveBeenCalled();
  });
});
