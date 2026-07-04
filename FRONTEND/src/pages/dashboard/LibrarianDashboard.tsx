import { useQuery } from '@tanstack/react-query';
import { getLibrarianStats, getOverdueLoans } from '@/api/librarian';
import { getNotifications } from '@/api/notifications';
import { POLL_INTERVAL_MS } from '@/lib/queryClient';
import { Badge, Spinner, ErrorState, StatCard } from '@/components/ui';
import { DashboardCard } from '@/components/dashboard/DashboardCard';
import { QueryList } from '@/components/dashboard/QueryList';
import { QuickActionLink } from '@/components/dashboard/QuickActionLink';
import { useAuthStore } from '@/store/auth';
import { ApiError } from '@/types/api';
import { formatDateTime } from '@/utils/date';

export function LibrarianDashboard() {
  const user = useAuthStore((state) => state.user);

  const statsQuery = useQuery({ queryKey: ['librarian', 'stats'], queryFn: getLibrarianStats });
  const overdueQuery = useQuery({
    queryKey: ['library', 'loans', 'overdue'],
    queryFn: getOverdueLoans,
    refetchInterval: POLL_INTERVAL_MS,
  });
  const notificationsQuery = useQuery({
    queryKey: ['notifications'],
    queryFn: getNotifications,
    refetchInterval: POLL_INTERVAL_MS,
  });

  const stats = statsQuery.data?.data;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold text-gray-900">Librarian Dashboard</h1>
        <p className="text-sm text-gray-500">Welcome back, {user?.fullName}.</p>
      </div>

      {statsQuery.isLoading ? (
        <div className="flex justify-center py-6">
          <Spinner />
        </div>
      ) : statsQuery.isError ? (
        <ErrorState
          message={statsQuery.error instanceof ApiError ? statsQuery.error.message : 'Unable to load library stats.'}
          onRetry={() => void statsQuery.refetch()}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Total Books" value={stats?.totalBooks ?? 0} icon="book" accent="primary" />
          <StatCard label="Borrowed Books" value={stats?.borrowedBooks ?? 0} icon="clipboard" accent="green" />
          <StatCard label="Overdue Books" value={stats?.overdueBooks ?? 0} icon="exclamation" accent="red" />
          <StatCard label="New Requests" value={stats?.newRequests ?? 0} icon="bell" accent="yellow" />
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="flex flex-col gap-6 lg:col-span-2">
          <DashboardCard title="Overdue Loans">
            <QueryList
              isLoading={overdueQuery.isLoading}
              isError={overdueQuery.isError}
              error={overdueQuery.error}
              data={overdueQuery.data?.data}
              onRetry={() => void overdueQuery.refetch()}
              emptyTitle="No overdue loans"
              emptyDescription="All borrowed books are within their due window."
            >
              {(items) => (
                <ul className="divide-y divide-gray-100">
                  {items.map((loan) => (
                    <li key={loan.transactionId} className="flex items-center justify-between gap-4 py-2.5 text-sm">
                      <div>
                        <p className="font-medium text-gray-900">{loan.book?.name ?? 'Unknown title'}</p>
                        <p className="text-gray-500">{loan.borrower?.fullName ?? 'Unknown borrower'}</p>
                      </div>
                      <Badge color="red">Due {formatDateTime(loan.dueDate)}</Badge>
                    </li>
                  ))}
                </ul>
              )}
            </QueryList>
          </DashboardCard>
        </div>

        <div className="flex flex-col gap-6">
          <DashboardCard title="Quick Actions">
            <div className="flex flex-col gap-2">
              <QuickActionLink to="/library" icon="book" label="Catalogue" />
              <QuickActionLink to="/library/approvals" icon="clipboard" label="Book Requests" />
              <QuickActionLink to="/library/returns" icon="clipboard" label="Return Requests" />
              <QuickActionLink to="/library/users" icon="users" label="Library Users" />
              <QuickActionLink to="/reports" icon="chart" label="Reports" />
            </div>
          </DashboardCard>

          <DashboardCard title="Notifications">
            <QueryList
              isLoading={notificationsQuery.isLoading}
              isError={notificationsQuery.isError}
              error={notificationsQuery.error}
              data={notificationsQuery.data?.data}
              onRetry={() => void notificationsQuery.refetch()}
              emptyTitle="No notifications"
              emptyDescription="You're all caught up."
            >
              {(items) => (
                <ul className="divide-y divide-gray-100">
                  {items.slice(0, 5).map((n) => (
                    <li key={n.id} className="py-2 text-sm">
                      <p className="font-medium text-gray-900">{n.title}</p>
                      <p className="text-gray-500">{n.message}</p>
                    </li>
                  ))}
                </ul>
              )}
            </QueryList>
          </DashboardCard>
        </div>
      </div>
    </div>
  );
}
