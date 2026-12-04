import { Router } from 'express';
import { handle, parse } from '@/lib/http';
import { requireAuth, requireRole } from '@/middleware/auth';
import * as invites from '@/modules/invites/actions';
import { acceptInvite, lookupInvite } from '@/modules/invites/invite-page';
import { createInviteSchema } from '@shared/schemas/invites';

export const invitesRouter = Router();
const base = '/api/projects/:projectId';

invitesRouter.get(`${base}/members`, requireRole('member'), handle((req) => invites.getMembersAction(req.params.projectId)));
// Auth only: returns null for non-members, as before.
invitesRouter.get(`${base}/members/me`, requireAuth, handle((req) => invites.getMyRoleAction(req.params.projectId)));
invitesRouter.delete(
  `${base}/members/:userId`,
  requireRole('admin'),
  handle((req) => invites.removeMemberAction({ projectId: req.params.projectId, userId: req.params.userId })),
);
invitesRouter.get(
  `${base}/invitations`,
  requireRole('admin'),
  handle((req) => invites.getPendingInvitationsAction(req.params.projectId)),
);
invitesRouter.post(
  `${base}/invitations`,
  requireRole('admin'),
  handle((req) => invites.createInviteAction({ ...parse(createInviteSchema, req.body), projectId: req.params.projectId })),
);
invitesRouter.delete(
  `${base}/invitations/:invitationId`,
  requireRole('admin'),
  handle((req) =>
    invites.revokeInviteAction({ projectId: req.params.projectId, invitationId: req.params.invitationId }),
  ),
);

// Invite page: lookup works signed out; accept needs a session.
invitesRouter.get('/api/invites/:token', handle((req) => lookupInvite(req.params.token)));
invitesRouter.post('/api/invites/:token/accept', requireAuth, handle((req) => acceptInvite(req.params.token)));
