import { eq } from 'drizzle-orm';
import { getMembership, getOptionalAuthUser } from '@/core/auth';
import { acceptInvitation, getInvitationByToken } from '@/core/db/queries';
import { db } from '@/core/db/client';
import { projects, users } from '@/core/db/schema';
import type { ApiResponse, InviteView } from '@/types';

/**
 * Same checks, in the same order, as the old server-rendered invite page, plus one:
 * an invite already accepted by the signed-in invitee (sign-up claims it) opens the project.
 * Shows only what that page showed to anyone holding the token.
 */
export async function lookupInvite(token: string): Promise<ApiResponse<InviteView>> {
  try {
    return { success: true, data: (await resolve(token)).view };
  } catch (error) {
    console.error('Failed to look up invitation:', error);
    return { success: false, error: 'Failed to load invitation' };
  }
}

/** Accept only when the lookup says "ready" (pending, not expired, signed in with the invited email). */
export async function acceptInvite(token: string): Promise<ApiResponse<InviteView>> {
  try {
    const { view, inviteId, userId } = await resolve(token);
    if (view.state !== 'ready') return { success: true, data: view };

    const projectId = await acceptInvitation(inviteId!, userId!);
    return {
      success: true,
      data: projectId ? { state: 'accepted', projectId } : { state: 'unavailable' },
    };
  } catch (error) {
    console.error('Failed to accept invitation:', error);
    return { success: false, error: 'Failed to accept invitation' };
  }
}

async function resolve(token: string): Promise<{ view: InviteView; inviteId?: string; userId?: string }> {
  const invite = await getInvitationByToken(token);
  if (!invite) return { view: { state: 'not_found' } };

  const [project] = await db
    .select({ name: projects.name })
    .from(projects)
    .where(eq(projects.id, invite.projectId))
    .limit(1);
  const projectName = project?.name ?? 'this project';

  if (invite.status === 'accepted') {
    // Email sign-up claims the invite before this page loads: send the invited member to the project.
    const me = await getOptionalAuthUser();
    if (me && me.email.toLowerCase() === invite.invitedEmail.toLowerCase() && (await getMembership(me.id, invite.projectId))) {
      return { view: { state: 'accepted', projectId: invite.projectId } };
    }
  }
  if (invite.status !== 'pending') return { view: { state: 'not_pending', status: invite.status } };
  if (invite.expiresAt.getTime() < Date.now()) {
    return { view: { state: 'expired', expiresAt: invite.expiresAt } };
  }

  const [inviter] = invite.invitedByUserId
    ? await db.select({ name: users.name }).from(users).where(eq(users.id, invite.invitedByUserId)).limit(1)
    : [];

  const me = await getOptionalAuthUser();
  if (!me) {
    return {
      view: {
        state: 'signed_out',
        projectName,
        inviterName: inviter?.name ?? null,
        invitedEmail: invite.invitedEmail,
        role: invite.role,
        expiresAt: invite.expiresAt,
      },
    };
  }

  if (me.email.toLowerCase() !== invite.invitedEmail.toLowerCase()) {
    return { view: { state: 'wrong_account', invitedEmail: invite.invitedEmail, signedInEmail: me.email } };
  }

  return { view: { state: 'ready', projectName }, inviteId: invite.id, userId: me.id };
}
