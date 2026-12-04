import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useSession } from '@/modules/auth/api';

/*
 * Route guards. A redirect keeps the query string and changes only the path.
 * Nothing renders until the session is known, so no page flashes before a redirect.
 */

/** Signed-in users on /, /sign-in, /sign-up go to /dashboard. */
export function PublicOnly() {
  const { data: user, isPending } = useSession();
  const { search } = useLocation();
  if (isPending) return null;
  if (user) return <Navigate to={{ pathname: '/dashboard', search }} replace />;
  return <Outlet />;
}

/** Signed-out users on /dashboard and /projects/* go to /sign-in. */
export function RequireAuth() {
  const { data: user, isPending } = useSession();
  const { search } = useLocation();
  if (isPending) return null;
  if (!user) return <Navigate to={{ pathname: '/sign-in', search }} replace />;
  return <Outlet />;
}
