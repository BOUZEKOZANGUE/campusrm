import { request } from '@/api/client';

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
}

export function getNotifications() {
  return request<NotificationItem[]>({ method: 'GET', url: '/notifications' });
}

/** Marks one notification as read. */
export function markNotificationRead(notificationId: string) {
  return request<NotificationItem>({ method: 'PATCH', url: `/notifications/${notificationId}/read` });
}

/** Marks every notification belonging to the current user as read. */
export function markAllNotificationsRead() {
  return request<null>({ method: 'PATCH', url: '/notifications/read-all' });
}
