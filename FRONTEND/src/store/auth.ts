import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { AuthUser, Role } from '@/types/api';

interface AuthState {
  token: string | null;
  user: AuthUser | null;
  expiresIn: string | null;
  isAuthenticated: boolean;
  setSession: (session: { token: string; user: AuthUser; expiresIn: string }) => void;
  logout: () => void;
  hasRole: (...roles: Role[]) => boolean;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      token: null,
      user: null,
      expiresIn: null,
      isAuthenticated: false,

      setSession: ({ token, user, expiresIn }) =>
        set({ token, user, expiresIn, isAuthenticated: true }),

      logout: () => set({ token: null, user: null, expiresIn: null, isAuthenticated: false }),

      hasRole: (...roles) => {
        const { user } = get();
        return !!user && roles.includes(user.role);
      },
    }),
    {
      name: 'campusrm-auth',
    }
  )
);
