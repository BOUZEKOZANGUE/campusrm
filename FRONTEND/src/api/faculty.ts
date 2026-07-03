import { request } from '@/api/client';

export interface FacultyStats {
  classesToday: number;
  pendingGrading: number;
  upcomingBookings: number;
  unreadNotifications: number;
}

export function getFacultyStats() {
  return request<FacultyStats>({ method: 'GET', url: '/faculty/stats' });
}
