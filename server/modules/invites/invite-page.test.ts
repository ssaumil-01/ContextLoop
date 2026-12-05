import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeDb } from '../../test/fake-db';

const s = vi.hoisted(() => ({
  invite: null as Record<string, unknown> | null,
  me: null as { id: string; email: string } | null,
  role: null as string | null,
}));
vi.mock('@/core/db/client', () => ({ db: fakeDb({ select: () => [{ name: 'Demo' }] }) }));
vi.mock('@/core/db/queries', () => ({
  getInvitationByToken: vi.fn(async () => s.invite),
  acceptInvitation: vi.fn(),
}));
vi.mock('@/core/auth', () => ({
  getOptionalAuthUser: vi.fn(async () => s.me),
  getMembership: vi.fn(async () => s.role),
}));

const { lookupInvite } = await import('./invite-page');
const accepted = {
  id: 'i1',
  projectId: 'p1',
  invitedEmail: 'carol@example.com',
  status: 'accepted',
  expiresAt: new Date(Date.now() + 86_400_000),
};

describe('lookupInvite on an invite that sign-up already accepted', () => {
  beforeEach(() => {
    s.invite = accepted;
    s.me = { id: 'u1', email: 'Carol@example.com' };
    s.role = 'member';
  });

  it('opens the project for the signed-in invitee who is a member', async () => {
    expect((await lookupInvite('t')).data).toEqual({ state: 'accepted', projectId: 'p1' });
  });

  it.each([
    ['signed out', () => (s.me = null)],
    ['another account', () => (s.me = { id: 'u2', email: 'eve@example.com' })],
    ['not a member (e.g. removed later)', () => (s.role = null)],
  ])('stays "not pending" when %s', async (_name, change) => {
    change();
    expect((await lookupInvite('t')).data).toEqual({ state: 'not_pending', status: 'accepted' });
  });
});
