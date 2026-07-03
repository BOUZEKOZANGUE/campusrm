import { useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getNotifications, markNotificationRead, markAllNotificationsRead, type NotificationItem } from '@/api/notifications';
import { POLL_INTERVAL_MS } from '@/lib/queryClient';
import { Icon, Spinner, ErrorState, EmptyState } from '@/components/ui';
import { useClickOutside } from '@/hooks/useClickOutside';
import { ApiError } from '@/types/api';
import { formatDateTime } from '@/utils/date';
import { cn } from '@/utils/cn';

export function NotificationsBell() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useClickOutside(ref, () => setOpen(false), open);
  const queryClient = useQueryClient();

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['notifications'],
    queryFn: getNotifications,
    refetchInterval: POLL_INTERVAL_MS,
  });

  const invalidate = () => void queryClient.invalidateQueries({ queryKey: ['notifications'] });

  const markReadMutation = useMutation({
    mutationFn: markNotificationRead,
    onSuccess: invalidate,
  });

  const markAllReadMutation = useMutation({
    mutationFn: markAllNotificationsRead,
    onSuccess: invalidate,
  });

  function handleSelect(n: NotificationItem) {
    if (!n.read) markReadMutation.mutate(n.id);
  }

  const items = data?.data ?? [];
  const unreadCount = items.filter((n) => !n.read).length;

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="relative rounded-full p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-700"
        aria-label="Notifications"
      >
        <Icon name="bell" />
        {unreadCount > 0 && (
          <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-semibold text-white">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 z-50 mt-2 w-80 rounded-lg bg-white p-2 shadow-lg ring-1 ring-gray-200">
          <div className="flex items-center justify-between px-2 py-1">
            <p className="text-sm font-semibold text-gray-900">Notifications</p>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() => markAllReadMutation.mutate()}
                disabled={markAllReadMutation.isPending}
                className="text-xs font-medium text-primary-600 hover:text-primary-700 disabled:opacity-60"
              >
                Mark all read
              </button>
            )}
          </div>
          {isLoading ? (
            <div className="flex justify-center py-6">
              <Spinner />
            </div>
          ) : isError ? (
            <ErrorState
              message={error instanceof ApiError ? error.message : 'Unable to load notifications.'}
              onRetry={() => void refetch()}
            />
          ) : items.length === 0 ? (
            <EmptyState title="No notifications" description="You're all caught up." />
          ) : (
            <ul className="max-h-80 divide-y divide-gray-100 overflow-y-auto">
              {items.map((n) => (
                <li key={n.id}>
                  <button
                    type="button"
                    onClick={() => handleSelect(n)}
                    className={cn(
                      'w-full px-2 py-2 text-left hover:bg-gray-50',
                      !n.read && 'bg-primary-50/50'
                    )}
                  >
                    <p className="text-sm font-medium text-gray-900">{n.title}</p>
                    <p className="text-sm text-gray-500">{n.message}</p>
                    <p className="mt-1 text-xs text-gray-400">{formatDateTime(n.createdAt)}</p>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
