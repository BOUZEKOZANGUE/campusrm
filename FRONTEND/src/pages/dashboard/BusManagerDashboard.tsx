import { useQuery } from '@tanstack/react-query';
import { getBuses } from '@/api/bus';
import { POLL_INTERVAL_MS } from '@/lib/queryClient';
import { Badge } from '@/components/ui';
import { DashboardCard } from '@/components/dashboard/DashboardCard';
import { QueryList } from '@/components/dashboard/QueryList';
import { QuickActionLink } from '@/components/dashboard/QuickActionLink';
import { useAuthStore } from '@/store/auth';
import { RESOURCE_STATUS_COLOR } from '@/utils/status';

export function BusManagerDashboard() {
  const user = useAuthStore((state) => state.user);

  const busesQuery = useQuery({ queryKey: ['bus', 'buses'], queryFn: getBuses, refetchInterval: POLL_INTERVAL_MS });

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold text-gray-900">Bus Manager Dashboard</h1>
        <p className="text-sm text-gray-500">Welcome back, {user?.fullName}.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="flex flex-col gap-6 lg:col-span-2">
          <DashboardCard title="Fleet Status">
            <QueryList
              isLoading={busesQuery.isLoading}
              isError={busesQuery.isError}
              error={busesQuery.error}
              data={busesQuery.data?.data}
              onRetry={() => void busesQuery.refetch()}
              emptyTitle="No buses configured"
            >
              {(items) => (
                <ul className="divide-y divide-gray-100">
                  {items.map((bus) => (
                    <li key={bus._id} className="flex items-center justify-between gap-4 py-2 text-sm">
                      <div>
                        <p className="font-medium text-gray-900">{bus.name}</p>
                        {bus.location && <p className="text-gray-500">{bus.location}</p>}
                      </div>
                      <Badge color={RESOURCE_STATUS_COLOR[bus.status] ?? 'gray'}>{bus.status}</Badge>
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
              <QuickActionLink to="/bus" icon="bus" label="Bus Availability" />
              <QuickActionLink to="/bus/fleet" icon="bus" label="Bus Fleet" />
              <QuickActionLink to="/bus/routes" icon="clipboard" label="Bus Routes" />
              <QuickActionLink to="/bus/trips" icon="chart" label="Bus Trips" />
              <QuickActionLink to="/bus/reports/occupancy" icon="chart" label="Occupancy Report" />
            </div>
          </DashboardCard>
        </div>
      </div>
    </div>
  );
}
