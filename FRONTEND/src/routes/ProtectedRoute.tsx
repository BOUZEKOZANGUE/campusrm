import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuthStore } from '@/store/auth';

/**
 * Requires an authenticated session; otherwise redirects to the landing page
 * with the Sign In tab pre-opened, preserving the attempted location so
 * LoginPage can send the user back there after a successful login.
 */
export function ProtectedRoute() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/" state={{ from: location, openAuth: 'login' }} replace />;
  }

  return <Outlet />;
}
