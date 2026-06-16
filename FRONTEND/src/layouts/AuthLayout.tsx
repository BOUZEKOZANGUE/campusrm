import { Outlet, Navigate } from 'react-router-dom';
import { useAuthStore } from '@/store/auth';
import { ROLE_HOME } from '@/constants/roles';

/** Layout for /login and /register. Redirects away if already authenticated. */
export function AuthLayout() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const role = useAuthStore((state) => state.user?.role);

  if (isAuthenticated && role) {
    return <Navigate to={ROLE_HOME[role]} replace />;
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-md">
        <div className="mb-6 text-center">
          <h1 className="text-2xl font-bold text-primary-700">CampusRM</h1>
          <p className="text-sm text-gray-500">Campus Resource Management</p>
        </div>
        <div className="rounded-lg bg-white p-6 shadow-sm ring-1 ring-gray-200">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
