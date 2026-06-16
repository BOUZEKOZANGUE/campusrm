import { Navigate, Outlet } from 'react-router-dom';
import { useAuthStore } from '@/store/auth';
import type { Role } from '@/types/api';

interface RoleRouteProps {
  allow: Role[];
}

/** Requires the current user's role to be in `allow`; otherwise redirects to /403. */
export function RoleRoute({ allow }: RoleRouteProps) {
  const hasRole = useAuthStore((state) => state.hasRole);

  if (!hasRole(...allow)) {
    return <Navigate to="/403" replace />;
  }

  return <Outlet />;
}
