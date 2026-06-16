import { Outlet, Navigate } from 'react-router-dom';
import { useAuthStore } from '@/store/auth';
import { ROLE_HOME } from '@/constants/roles';

/** Split layout for the login screen: brand panel on the left, auth card on the right. */
export function SplitAuthLayout() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const role = useAuthStore((state) => state.user?.role);

  if (isAuthenticated && role) {
    return <Navigate to={ROLE_HOME[role]} replace />;
  }

  return (
    <div className="flex min-h-screen">
      <div className="relative hidden w-1/2 flex-col justify-between bg-primary-800 p-12 text-white lg:flex">
        <span className="text-2xl font-bold">CampusRM</span>
        <div className="max-w-md">
          <h1 className="text-3xl font-bold leading-tight">Campus Resource Management</h1>
          <p className="mt-4 text-primary-100">
            One platform to manage labs, equipment, the library, transport and academics across campus.
          </p>
        </div>
        <p className="text-sm text-primary-200">© {new Date().getFullYear()} CampusRM. All rights reserved.</p>
      </div>

      <div className="flex flex-1 items-center justify-center bg-gray-50 px-4 py-12">
        <div className="w-full max-w-md">
          <div className="mb-6 text-center lg:hidden">
            <h1 className="text-2xl font-bold text-primary-700">CampusRM</h1>
            <p className="text-sm text-gray-500">Campus Resource Management</p>
          </div>
          <div className="rounded-lg bg-white p-8 shadow-sm ring-1 ring-gray-200">
            <Outlet />
          </div>
        </div>
      </div>
    </div>
  );
}
