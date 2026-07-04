import { useQuery } from '@tanstack/react-query';
import { getOverdueEquipmentCheckouts } from '@/api/equipment';
import { POLL_INTERVAL_MS } from '@/lib/queryClient';
import { Badge } from '@/components/ui';
import { DashboardCard } from '@/components/dashboard/DashboardCard';
import { QueryList } from '@/components/dashboard/QueryList';
import { QuickActionLink } from '@/components/dashboard/QuickActionLink';
import { useAuthStore } from '@/store/auth';
import { formatDateTime } from '@/utils/date';

export function EquipmentManagerDashboard() {
  const user = useAuthStore((state) => state.user);

  const overdueQuery = useQuery({
    queryKey: ['equipment', 'overdue'],
    queryFn: getOverdueEquipmentCheckouts,
    refetchInterval: POLL_INTERVAL_MS,
  });

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold text-gray-900">Equipment Manager Dashboard</h1>
        <p className="text-sm text-gray-500">Welcome back, {user?.fullName}.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="flex flex-col gap-6 lg:col-span-2">
          <DashboardCard title="Overdue Checkouts">
            <QueryList
              isLoading={overdueQuery.isLoading}
              isError={overdueQuery.isError}
              error={overdueQuery.error}
              data={overdueQuery.data?.data}
              onRetry={() => void overdueQuery.refetch()}
              emptyTitle="Nothing overdue"
              emptyDescription="All checked-out equipment is within its due window."
            >
              {(items) => (
                <ul className="divide-y divide-gray-100">
                  {items.map((item) => (
                    <li key={item._id} className="flex items-center justify-between gap-4 py-2.5 text-sm">
                      <div>
                        <p className="font-medium text-gray-900">{item.resource?.name ?? 'Unknown item'}</p>
                        <p className="text-gray-500">{item.createdBy?.fullName ?? 'Unknown user'}</p>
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
              <QuickActionLink to="/equipment" icon="cpu" label="Equipment" />
              <QuickActionLink to="/equipment/approvals" icon="clipboard" label="Equipment Approvals" />
              <QuickActionLink to="/equipment/returns" icon="clipboard" label="Return Requests" />
              <QuickActionLink to="/equipment/users" icon="users" label="Equipment Users" />
              <QuickActionLink to="/equipment/reports/usage" icon="chart" label="Usage Report" />
            </div>
          </DashboardCard>
        </div>
      </div>
    </div>
  );
}
