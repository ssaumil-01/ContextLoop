import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { User } from '@supabase/supabase-js';

const q = vi.hoisted(() => ({
  getUserById: vi.fn(),
  upsertUser: vi.fn(async () => ({})),
  claimPendingInvitations: vi.fn(async () => []),
}));
vi.mock('@/core/db/queries', () => q);
vi.mock('@/lib/supabase/server', () => ({ createClient: vi.fn() }));

const { syncOAuthUser } = await import('./actions');
const googleUser = {
  id: 'g1',
  email: 'g@example.com',
  user_metadata: { full_name: 'Gee', avatar_url: 'https://x/a.png' },
} as unknown as User;

describe('syncOAuthUser (Google sign-in)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('creates the users row and claims invites on first sign-in', async () => {
    q.getUserById.mockResolvedValue(null);
    await syncOAuthUser(googleUser);
    expect(q.upsertUser).toHaveBeenCalledWith({ id: 'g1', email: 'g@example.com', name: 'Gee', avatarUrl: 'https://x/a.png' });
    expect(q.claimPendingInvitations).toHaveBeenCalledWith('g1', 'g@example.com');
  });

  it('leaves an existing row (and its name) alone', async () => {
    q.getUserById.mockResolvedValue({ id: 'g1' });
    await syncOAuthUser(googleUser);
    expect(q.upsertUser).not.toHaveBeenCalled();
  });

  it('does not throw when the database fails', async () => {
    q.getUserById.mockRejectedValue(new Error('db down'));
    vi.spyOn(console, 'error').mockImplementation(() => {});
    await expect(syncOAuthUser(googleUser)).resolves.toBeUndefined();
  });
});
