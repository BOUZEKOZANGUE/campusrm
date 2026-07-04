import { request } from '@/api/client';
import type { Role } from '@/types/api';

export type LibraryAccessStatus = 'ACTIVE' | 'BLOCKED';

/** A borrower-role user (STUDENT/FACULTY/STAFF) as shown on the library user-management screen. */
export interface LibraryUser {
  _id: string;
  fullName: string;
  email: string;
  role: Role;
  department?: string;
  libraryAccess: LibraryAccessStatus;
  libraryBlockReason?: string;
  activeLoans: number;
  overdueLoans: number;
}

export interface GetLibraryUsersParams {
  search?: string;
  status?: LibraryAccessStatus;
}

/** GET /library/users — lists users with library access, for the librarian's user-management screen. */
export function getLibraryUsers(params: GetLibraryUsersParams = {}) {
  return request<LibraryUser[]>({ method: 'GET', url: '/library/users', params });
}

/** PUT /library/users/:id/block — blocks a user from library access only, with a required reason. */
export function blockLibraryAccess(userId: string, reason: string) {
  return request<LibraryUser>({
    method: 'PUT',
    url: `/library/users/${userId}/block`,
    data: { reason },
  });
}

/** PUT /library/users/:id/unblock — restores a user's library access. */
export function unblockLibraryAccess(userId: string) {
  return request<LibraryUser>({ method: 'PUT', url: `/library/users/${userId}/unblock` });
}
