import { request } from '@/api/client';
import type { Role } from '@/types/api';

export type EquipmentAccessStatus = 'ACTIVE' | 'BLOCKED';

/** A borrower-role user as shown on the equipment user-management screen. */
export interface EquipmentUser {
  _id: string;
  fullName: string;
  email: string;
  role: Role;
  department?: string;
  equipmentAccess: EquipmentAccessStatus;
  equipmentAccessBlockReason?: string;
  activeCheckouts: number;
  overdueCheckouts: number;
}

export interface GetEquipmentUsersParams {
  search?: string;
  status?: EquipmentAccessStatus;
}

/** GET /equipment/users — lists users with equipment access, for the manager's user-management screen. */
export function getEquipmentUsers(params: GetEquipmentUsersParams = {}) {
  return request<EquipmentUser[]>({ method: 'GET', url: '/equipment/users', params });
}

/** PUT /equipment/users/:id/block — blocks a user from equipment access only, with a required reason. */
export function blockEquipmentAccess(userId: string, reason: string) {
  return request<EquipmentUser>({
    method: 'PUT',
    url: `/equipment/users/${userId}/block`,
    data: { reason },
  });
}

/** PUT /equipment/users/:id/unblock — restores a user's equipment access. */
export function unblockEquipmentAccess(userId: string) {
  return request<EquipmentUser>({ method: 'PUT', url: `/equipment/users/${userId}/unblock` });
}
