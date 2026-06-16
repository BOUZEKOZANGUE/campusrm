import { request } from '@/api/client';
import type { Role } from '@/types/api';

export interface AdminStats {
  totalUsers: number;
  activeBookings: number;
  pendingApprovals: number;
  overdueItems: number;
}

export interface ActivityItem {
  id: string;
  action: string;
  entityType: string;
  performedBy?: string;
  timestamp: string;
}

export interface AuditFlag {
  id: string;
  action: string;
  details: string;
  timestamp: string;
}

export interface RoleCount {
  role: Role;
  count: number;
}

/** A user account as returned by the admin user-management endpoints. */
export interface AdminUser {
  _id: string;
  userId: string;
  fullName: string;
  email: string;
  role: Role;
  department?: string;
  phone?: string;
  isActive: boolean;
  createdAt: string;
}

export type AccountStatus = 'PENDING' | 'ACTIVE' | 'ALL';

export interface GetUsersParams {
  status?: AccountStatus;
  role?: Role;
  page?: number;
  limit?: number;
}

/** TODO: backend endpoint not implemented yet. Intended path: GET /admin/stats */
export function getAdminStats() {
  return request<AdminStats>({ method: 'GET', url: '/admin/stats' });
}

/** TODO: backend endpoint not implemented yet. Intended path: GET /admin/activity */
export function getRecentActivity() {
  return request<ActivityItem[]>({ method: 'GET', url: '/admin/activity' });
}

/** TODO: backend endpoint not implemented yet. Intended path: GET /admin/audit-flags */
export function getAuditFlags() {
  return request<AuditFlag[]>({ method: 'GET', url: '/admin/audit-flags' });
}

export function getUsersByRole() {
  return request<RoleCount[]>({ method: 'GET', url: '/admin/users/by-role' });
}

/** Lists user accounts for the admin "Manage Users" screen, with pagination. */
export function getUsers(params: GetUsersParams = {}) {
  return request<AdminUser[]>({ method: 'GET', url: '/admin/users', params });
}

/** Activates a pending account so the user can log in. */
export function approveUser(userId: string) {
  return request<AdminUser>({ method: 'PATCH', url: `/admin/users/${userId}/approve` });
}

/** Rejects (and removes) a pending account request. */
export function rejectUser(userId: string) {
  return request<null>({ method: 'PATCH', url: `/admin/users/${userId}/reject` });
}

export interface RegistryEntry {
  _id: string;
  schoolId: string;
  name: string;
  email: string;
  role: Role;
  department?: string;
  createdAt: string;
}

/** Returns all institutional registry entries; pass search= to filter. */
export function getInstitutionalRegistry(search?: string) {
  return request<RegistryEntry[]>({ method: 'GET', url: '/admin/registry', params: search ? { search } : {} });
}

export interface BadgeCounts {
  pendingUsers?: number;
  pendingLabBookings?: number;
  pendingEquipmentRequests?: number;
}

/** Returns pending-action counts for sidebar notification badges. */
export function getBadgeCounts() {
  return request<BadgeCounts>({ method: 'GET', url: '/admin/badge-counts' });
}

export interface AuditLogEntry {
  id: string;
  action: string;
  entityType: string;
  performedBy: string | null;
  email: string | null;
  role: Role | null;
  ipAddress: string | null;
  details: Record<string, unknown> | null;
  timestamp: string;
}

export interface AuditLogParams {
  page?: number;
  limit?: number;
  action?: string;
  search?: string;
  dateFrom?: string;
  dateTo?: string;
}

export function getAuditLog(params: AuditLogParams = {}) {
  return request<AuditLogEntry[]>({ method: 'GET', url: '/admin/audit-log', params });
}
