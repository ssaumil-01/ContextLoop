import { useEffect, useRef } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { cn } from '@/lib/utils';
import { acceptInvite, lookupInvite } from '@/modules/invites/api';
import { unwrap } from '@/lib/api';
import type { InviteView } from '@/types';

/**
 * Was a server-rendered page that looked up the invite and accepted it while rendering.
 * Now: look it up (works signed out), and if it is ready for this account, accept it once.
 */
export default function InviteAcceptPage() {
  const { token = '' } = useParams<{ token: string }>();
  const queryClient = useQueryClient();
  const lookup = useQuery({ queryKey: ['invite', token], queryFn: () => unwrap(lookupInvite(token)) });

  const accept = useMutation({
    mutationFn: () => unwrap(acceptInvite(token)),
    onSuccess: (view) => {
      if (view.state === 'accepted') queryClient.invalidateQueries({ queryKey: ['projects'] });
    },
  });

  // StrictMode runs effects twice in development; a second accept would report "unavailable".
  const acceptStarted = useRef(false);
  useEffect(() => {
    // Already accepted (sign-up claims the invite): the project list must include it.
    if (lookup.data?.state === 'accepted') queryClient.invalidateQueries({ queryKey: ['projects'] });
    if (lookup.data?.state === 'ready' && !acceptStarted.current) {
      acceptStarted.current = true;
      accept.mutate();
    }
  }, [lookup.data, accept, queryClient]);

  if (lookup.isPending) return null;
  if (lookup.isError) {
    return (
      <Shell title="Invitation unavailable">
        <p className="text-muted-foreground">{lookup.error.message}</p>
      </Shell>
    );
  }

  const view: InviteView = accept.data ?? lookup.data;
  if (view.state === 'ready') return null; // accepting
  if (accept.isError) {
    return (
      <Shell title="Invitation unavailable">
        <p className="text-muted-foreground">{accept.error.message}</p>
      </Shell>
    );
  }

  return <InviteScreen view={view} token={token} />;
}

function InviteScreen({ view, token }: { view: Exclude<InviteView, { state: 'ready' }>; token: string }) {
  switch (view.state) {
    case 'not_found':
      return (
        <Shell title="Invitation not found">
          <p className="text-muted-foreground">
            This invitation link is invalid. It may have been mistyped or the
            invitation may no longer exist.
          </p>
        </Shell>
      );

    case 'not_pending':
      return (
        <Shell title="Invitation unavailable">
          <p className="text-muted-foreground">
            This invitation is <strong>{view.status}</strong> and can no longer
            be accepted. Ask a project admin to send a new one.
          </p>
        </Shell>
      );

    case 'expired':
      return (
        <Shell title="Invitation expired">
          <p className="text-muted-foreground">
            This invitation expired on {view.expiresAt.toLocaleDateString()}.
            Ask a project admin to send a new one.
          </p>
        </Shell>
      );

    case 'signed_out': {
      // Signed out — bounce via sign-in / sign-up.
      const nextUrl = `/invite/${token}`;
      const signInHref = `/sign-in?next=${encodeURIComponent(nextUrl)}`;
      const signUpHref = `/sign-up?next=${encodeURIComponent(nextUrl)}&email=${encodeURIComponent(view.invitedEmail)}`;
      return (
        <Shell title={`Join ${view.projectName}`}>
          <p className="text-muted-foreground">
            {view.inviterName ? <strong>{view.inviterName}</strong> : 'Someone'} invited{' '}
            <strong>{view.invitedEmail}</strong> to collaborate on{' '}
            <strong>{view.projectName}</strong> as a <em>{view.role}</em>.
          </p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Link to={signInHref} className={buttonClass('default', 'flex-1')}>
              Sign in to accept
            </Link>
            <Link to={signUpHref} className={buttonClass('outline', 'flex-1')}>
              Create an account
            </Link>
          </div>
          <p className="text-xs text-muted-foreground">
            Expires {view.expiresAt.toLocaleDateString()}.
          </p>
        </Shell>
      );
    }

    case 'wrong_account':
      // Signed in but email does not match the invitation target.
      return (
        <Shell title="Wrong account">
          <p className="text-muted-foreground">
            This invitation was sent to{' '}
            <strong>{view.invitedEmail}</strong>, but you are signed in as{' '}
            <strong>{view.signedInEmail}</strong>. Sign out and sign in with the invited
            email to accept, or ask the project admin to re-send the invite to
            your current email.
          </p>
          <Link to="/dashboard" className={buttonClass('outline')}>
            Go to dashboard
          </Link>
        </Shell>
      );

    case 'unavailable':
      return (
        <Shell title="Invitation unavailable">
          <p className="text-muted-foreground">
            This invitation could not be accepted. It may have just expired or
            been revoked.
          </p>
        </Shell>
      );

    case 'accepted':
      return <Navigate to={`/projects/${view.projectId}/board`} replace />;
  }
}

function buttonClass(variant: 'default' | 'outline', extra?: string): string {
  return cn(
    'inline-flex items-center justify-center rounded-md h-10 px-4 py-2 text-sm font-medium transition-colors',
    variant === 'default' && 'bg-primary text-primary-foreground hover:bg-primary/90',
    variant === 'outline' &&
      'border border-input bg-background hover:bg-accent hover:text-accent-foreground',
    extra,
  );
}

function Shell({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950 px-4">
      <div className="w-full max-w-md space-y-5 rounded-3xl bg-white dark:bg-slate-900 p-8 shadow-lg border border-slate-100 dark:border-slate-800">
        <h1 className="text-2xl font-bold">{title}</h1>
        {children}
      </div>
    </div>
  );
}
