import { request } from '@/api/client';

export interface StudentStats {
  activeBookings: number;
  borrowedBooks: number;
  overdueItems: number;
  unreadNotifications: number;
}

/** TODO: backend endpoint not implemented yet. Intended path: GET /students/me/stats */
export function getStudentStats() {
  return request<StudentStats>({ method: 'GET', url: '/students/me/stats' });
}
