import { request } from '@/api/client';

export interface FacultyStats {
  classesToday: number;
  pendingGrading: number;
  upcomingBookings: number;
  unreadNotifications: number;
}

/** TODO: backend endpoint not implemented yet. Intended path: GET /faculty/stats */
export function getFacultyStats() {
  return request<FacultyStats>({ method: 'GET', url: '/faculty/stats' });
}
