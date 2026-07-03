import { request } from '@/api/client';

export interface StudentStats {
  activeBookings: number;
  borrowedBooks: number;
  overdueItems: number;
  unreadNotifications: number;
}

export function getStudentStats() {
  return request<StudentStats>({ method: 'GET', url: '/students/me/stats' });
}
