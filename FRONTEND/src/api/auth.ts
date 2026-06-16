import { request } from '@/api/client';
import type { AuthUser, Role } from '@/types/api';

export interface LoginPayload {
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  expiresIn: string;
  user: AuthUser;
}

export interface RegisterPayload {
  schoolId: string;
  password: string;
  phone?: string;
}

export interface RegisterResponse {
  userId: string;
  email: string;
  role: Role;
  fullName: string;
}

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
}

export function login(payload: LoginPayload) {
  return request<LoginResponse>({ method: 'POST', url: '/auth/login', data: payload });
}

export function register(payload: RegisterPayload) {
  return request<RegisterResponse>({ method: 'POST', url: '/auth/register', data: payload });
}

export function logout() {
  return request<null>({ method: 'POST', url: '/auth/logout' });
}

export function changePassword(payload: ChangePasswordPayload) {
  return request<null>({ method: 'POST', url: '/auth/change-password', data: payload });
}
