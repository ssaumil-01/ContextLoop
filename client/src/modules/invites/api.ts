import type * as Invites from '@server/modules/invites/actions';
import type * as InvitePage from '@server/modules/invites/invite-page';
import type { MemberRole } from '@server/core/db/schema';
import { api, type ActionResult } from '@/lib/api';

export type { InvitationWithInviter, MemberWithUser } from '@server/modules/invites/actions';

const base = (projectId: string) => `/api/projects/${projectId}`;

export const getMembersAction = (projectId: string) =>
  api<ActionResult<typeof Invites.getMembersAction>>('GET', `${base(projectId)}/members`);
export const getMyRoleAction = (projectId: string) =>
  api<ActionResult<typeof Invites.getMyRoleAction>>('GET', `${base(projectId)}/members/me`);
export const removeMemberAction = (input: { projectId: string; userId: string }) =>
  api<ActionResult<typeof Invites.removeMemberAction>>('DELETE', `${base(input.projectId)}/members/${input.userId}`);
export const getPendingInvitationsAction = (projectId: string) =>
  api<ActionResult<typeof Invites.getPendingInvitationsAction>>('GET', `${base(projectId)}/invitations`);
export const createInviteAction = ({ projectId, ...input }: { projectId: string; email: string; role?: MemberRole }) =>
  api<ActionResult<typeof Invites.createInviteAction>>('POST', `${base(projectId)}/invitations`, input);
export const revokeInviteAction = (input: { projectId: string; invitationId: string }) =>
  api<ActionResult<typeof Invites.revokeInviteAction>>(
    'DELETE',
    `${base(input.projectId)}/invitations/${input.invitationId}`,
  );

export const lookupInvite = (token: string) =>
  api<ActionResult<typeof InvitePage.lookupInvite>>('GET', `/api/invites/${encodeURIComponent(token)}`);
export const acceptInvite = (token: string) =>
  api<ActionResult<typeof InvitePage.acceptInvite>>('POST', `/api/invites/${encodeURIComponent(token)}/accept`);
