import { request } from '@/api/client';

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
}

/**
 * TODO: backend does not yet expose a notifications endpoint.
 * Intended path: GET /api/v1/notifications
 */
export function getNotifications() {
  return request<NotificationItem[]>({ method: 'GET', url: '/notifications' });
}
