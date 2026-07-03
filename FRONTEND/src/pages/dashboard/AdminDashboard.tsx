import { useQuery } from '@tanstack/react-query';
import { getAdminStats, getRecentActivity, getAuditFlags, getUsersByRole, getDashboardCharts } from '@/api/admin';
import { getOverdueEquipmentCheckouts } from '@/api/equipment';
import { POLL_INTERVAL_MS } from '@/lib/queryClient';
import { Badge, Spinner, ErrorState, StatCard } from '@/components/ui';
import { DashboardCard } from '@/components/dashboard/DashboardCard';
import { QueryList } from '@/components/dashboard/QueryList';
import { QuickActionLink } from '@/components/dashboard/QuickActionLink';
import {
  ActivityTrendChart,
  BookingsByStatusChart,
  ResourceStatusChart,
  UsersByRolePieChart,
} from '@/components/charts/DashboardCharts';
import { useAuthStore } from '@/store/auth';
import { ROLE_LABELS } from '@/constants/roles';
import { ApiError } from '@/types/api';
import { formatDateTime } from '@/utils/date';

export function AdminDashboard() {
  const user = useAuthStore((state) => state.user);

  const statsQuery = useQuery({ queryKey: ['admin', 'stats'], queryFn: getAdminStats });
  const activityQuery = useQuery({
    queryKey: ['admin', 'activity'],
    queryFn: getRecentActivity,
    refetchInterval: POLL_INTERVAL_MS,
  });
  const flagsQuery = useQuery({
    queryKey: ['admin', 'audit-flags'],
    queryFn: getAuditFlags,
    refetchInterval: POLL_INTERVAL_MS,
  });
  const usersByRoleQuery = useQuery({ queryKey: ['admin', 'users-by-role'], queryFn: getUsersByRole });
  const chartsQuery = useQuery({ queryKey: ['admin', 'dashboard-charts'], queryFn: () => getDashboardCharts() });
  const maintenanceQuery = useQuery({
    queryKey: ['equipment', 'overdue'],
    queryFn: getOverdueEquipmentCheckouts,
    refetchInterval: POLL_INTERVAL_MS,
  });

  const stats = statsQuery.data?.data;
  const charts = chartsQuery.data?.data;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold text-gray-900">Admin Overview</h1>
        <p className="text-sm text-gray-500">Welcome back, {user?.fullName}.</p>
      </div>

      {statsQuery.isLoading ? (
        <div className="flex justify-center py-6">
          <Spinner />
        </div>
      ) : statsQuery.isError ? (
        <ErrorState
          message={
            statsQuery.error instanceof ApiError ? statsQuery.error.message : 'Unable to load overview statistics.'
          }
          onRetry={() => void statsQuery.refetch()}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Total Users" value={stats?.totalUsers ?? 0} icon="users" accent="primary" />
          <StatCard label="Active Bookings" value={stats?.activeBookings ?? 0} icon="beaker" accent="green" />
          <StatCard label="Pending Approvals" value={stats?.pendingApprovals ?? 0} icon="clipboard" accent="yellow" />
          <StatCard label="Overdue Items" value={stats?.overdueItems ?? 0} icon="exclamation" accent="red" />
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <DashboardCard title="Booking Activity (last 14 days)">
          {chartsQuery.isLoading ? (
            <div className="flex justify-center py-10">
              <Spinner />
            </div>
          ) : chartsQuery.isError ? (
            <ErrorState
              message={chartsQuery.error instanceof ApiError ? chartsQuery.error.message : 'Unable to load chart data.'}
              onRetry={() => void chartsQuery.refetch()}
            />
          ) : (
            <ActivityTrendChart data={charts?.activityTrend ?? []} />
          )}
        </DashboardCard>

        <DashboardCard title="Bookings by Status">
          {chartsQuery.isLoading ? (
            <div className="flex justify-center py-10">
              <Spinner />
            </div>
          ) : chartsQuery.isError ? (
            <ErrorState
              message={chartsQuery.error instanceof ApiError ? chartsQuery.error.message : 'Unable to load chart data.'}
              onRetry={() => void chartsQuery.refetch()}
            />
          ) : (
            <BookingsByStatusChart data={charts?.bookingsByStatus ?? []} />
          )}
        </DashboardCard>

        <DashboardCard title="Resource Availability">
          {chartsQuery.isLoading ? (
            <div className="flex justify-center py-10">
              <Spinner />
            </div>
          ) : chartsQuery.isError ? (
            <ErrorState
              message={chartsQuery.error instanceof ApiError ? chartsQuery.error.message : 'Unable to load chart data.'}
              onRetry={() => void chartsQuery.refetch()}
            />
          ) : (
            <ResourceStatusChart data={charts?.resourceStatus ?? []} />
          )}
        </DashboardCard>

        <DashboardCard title="Users by Role">
          <QueryList
            isLoading={usersByRoleQuery.isLoading}
            isError={usersByRoleQuery.isError}
            error={usersByRoleQuery.error}
            data={usersByRoleQuery.data?.data}
            onRetry={() => void usersByRoleQuery.refetch()}
            emptyTitle="No user data"
          >
            {(items) => (
              <>
                <UsersByRolePieChart data={items} />
                <ul className="mt-2 flex flex-col gap-2">
                  {items.map((entry) => (
                    <li key={entry.role} className="flex items-center justify-between text-sm">
                      <span className="text-gray-700">{ROLE_LABELS[entry.role]}</span>
                      <Badge>{entry.count}</Badge>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </QueryList>
        </DashboardCard>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="flex flex-col gap-6 lg:col-span-2">
          <DashboardCard title="Recent Activity">
            <QueryList
              isLoading={activityQuery.isLoading}
              isError={activityQuery.isError}
              error={activityQuery.error}
              data={activityQuery.data?.data}
              onRetry={() => void activityQuery.refetch()}
              emptyTitle="No recent activity"
              emptyDescription="Actions across the platform will appear here."
            >
              {(items) => (
                <ul className="divide-y divide-gray-100">
                  {items.map((item) => (
                    <li key={item.id} className="flex items-center justify-between gap-4 py-2.5 text-sm">
                      <div>
                        <p className="font-medium text-gray-900">{item.action.replaceAll('_', ' ')}</p>
                        <p className="text-gray-500">
                          {item.entityType}
                          {item.performedBy ? ` · ${item.performedBy}` : ''}
                        </p>
                      </div>
                      <span className="shrink-0 text-xs text-gray-400">{formatDateTime(item.timestamp)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </QueryList>
          </DashboardCard>

          <DashboardCard title="Audit Flags">
            <QueryList
              isLoading={flagsQuery.isLoading}
              isError={flagsQuery.isError}
              error={flagsQuery.error}
              data={flagsQuery.data?.data}
              onRetry={() => void flagsQuery.refetch()}
              emptyTitle="No flagged events"
              emptyDescription="Suspicious or noteworthy actions will be flagged here."
            >
              {(items) => (
                <ul className="divide-y divide-gray-100">
                  {items.map((flag) => (
                    <li key={flag.id} className="flex items-start gap-3 py-2.5 text-sm">
                      <Badge color="red">{flag.action.replaceAll('_', ' ')}</Badge>
                      <div className="min-w-0 flex-1">
                        <p className="text-gray-700">{flag.details}</p>
                        <p className="text-xs text-gray-400">{formatDateTime(flag.timestamp)}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </QueryList>
          </DashboardCard>

          <DashboardCard title="Equipment Maintenance — Overdue Checkouts">
            <QueryList
              isLoading={maintenanceQuery.isLoading}
              isError={maintenanceQuery.isError}
              error={maintenanceQuery.error}
              data={maintenanceQuery.data?.data}
              onRetry={() => void maintenanceQuery.refetch()}
              emptyTitle="Nothing overdue"
              emptyDescription="All checked-out equipment is within its due window."
            >
              {(items) => (
                <ul className="divide-y divide-gray-100">
                  {items.map((item) => (
                    <li key={item._id} className="flex items-center justify-between gap-4 py-2.5 text-sm">
                      <div>
                        <p className="font-medium text-gray-900">{item.resource?.name ?? 'Unknown item'}</p>
                        <p className="text-gray-500">
                          {item.createdBy?.fullName ?? 'Unknown user'}
                          {item.resource?.location ? ` · ${item.resource.location}` : ''}
                        </p>
                      </div>
                      <Badge color="red">Due {formatDateTime(item.dueTime)}</Badge>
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
              <QuickActionLink to="/admin/users" icon="users" label="Manage Users" />
              <QuickActionLink to="/admin/audit-log" icon="shield" label="View Audit Log" />
              <QuickActionLink to="/labs" icon="beaker" label="Labs & Rooms" />
              <QuickActionLink to="/equipment" icon="cpu" label="Equipment" />
              <QuickActionLink to="/reports" icon="chart" label="Reports" />
            </div>
          </DashboardCard>

          <DashboardCard title="Users by Role">
            <QueryList
              isLoading={usersByRoleQuery.isLoading}
              isError={usersByRoleQuery.isError}
              error={usersByRoleQuery.error}
              data={usersByRoleQuery.data?.data}
              onRetry={() => void usersByRoleQuery.refetch()}
              emptyTitle="No user data"
            >
              {(items) => (
                <ul className="flex flex-col gap-2">
                  {items.map((entry) => (
                    <li key={entry.role} className="flex items-center justify-between text-sm">
                      <span className="text-gray-700">{ROLE_LABELS[entry.role]}</span>
                      <Badge>{entry.count}</Badge>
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
