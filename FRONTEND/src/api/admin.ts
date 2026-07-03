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

export type UserAccountStatus = 'PENDING' | 'ACTIVE' | 'BLOCKED';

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
  status: UserAccountStatus;
  createdAt: string;
}

export type AccountStatus = UserAccountStatus | 'ALL';

export interface GetUsersParams {
  status?: AccountStatus;
  role?: Role;
  page?: number;
  limit?: number;
}

export function getAdminStats() {
  return request<AdminStats>({ method: 'GET', url: '/admin/stats' });
}

export function getRecentActivity() {
  return request<ActivityItem[]>({ method: 'GET', url: '/admin/activity' });
}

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

/** Blocks an active account, revoking login access without deleting it. */
export function blockUser(userId: string) {
  return request<AdminUser>({ method: 'PATCH', url: `/admin/users/${userId}/block` });
}

/** Restores login access for a previously blocked account. */
export function unblockUser(userId: string) {
  return request<AdminUser>({ method: 'PATCH', url: `/admin/users/${userId}/unblock` });
}

/** Permanently deletes an account. Fails if it has open bookings or unreturned items. */
export function deleteUser(userId: string) {
  return request<null>({ method: 'DELETE', url: `/admin/users/${userId}` });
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
  pendingLibraryRequests?: number;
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

export type ResourceType = 'ROOM' | 'EQUIPMENT' | 'LAB' | 'BUS' | 'OTHER';
export type ResourceStatus = 'AVAILABLE' | 'BOOKED' | 'CHECKED_OUT' | 'MAINTENANCE' | 'RETIRED';
export type BookingStatus = 'PENDING' | 'CONFIRMED' | 'CANCELLED' | 'COMPLETED' | 'REJECTED' | 'DELAYED';

export interface BookingsByStatusEntry {
  status: BookingStatus;
  resourceType: ResourceType;
  count: number;
}

export interface ResourceStatusEntry {
  type: ResourceType;
  status: ResourceStatus;
  count: number;
}

export interface ActivityTrendPoint {
  date: string;
  count: number;
}

export interface DashboardCharts {
  bookingsByStatus: BookingsByStatusEntry[];
  resourceStatus: ResourceStatusEntry[];
  activityTrend: ActivityTrendPoint[];
}

/** Aggregated datasets for the admin dashboard's charts. trendDays clamps to [7, 60], default 14. */
export function getDashboardCharts(trendDays?: number) {
  return request<DashboardCharts>({
    method: 'GET',
    url: '/admin/dashboard-charts',
    params: trendDays ? { trendDays } : {},
  });
}
