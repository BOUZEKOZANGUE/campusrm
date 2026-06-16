import { useQuery } from '@tanstack/react-query';
import { getLabs } from '@/api/labs';
import { POLL_INTERVAL_MS } from '@/lib/queryClient';
import { Badge } from '@/components/ui';
import { DashboardCard } from '@/components/dashboard/DashboardCard';
import { QueryList } from '@/components/dashboard/QueryList';
import { QuickActionLink } from '@/components/dashboard/QuickActionLink';
import { useAuthStore } from '@/store/auth';
import { RESOURCE_STATUS_COLOR } from '@/utils/status';

export function LabManagerDashboard() {
  const user = useAuthStore((state) => state.user);

  const labsQuery = useQuery({ queryKey: ['labs'], queryFn: getLabs, refetchInterval: POLL_INTERVAL_MS });

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold text-gray-900">Lab Manager Dashboard</h1>
        <p className="text-sm text-gray-500">Welcome back, {user?.fullName}.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="flex flex-col gap-6 lg:col-span-2">
          <DashboardCard title="Lab & Room Availability">
            <QueryList
              isLoading={labsQuery.isLoading}
              isError={labsQuery.isError}
              error={labsQuery.error}
              data={labsQuery.data?.data}
              onRetry={() => void labsQuery.refetch()}
              emptyTitle="No labs configured"
            >
              {(items) => (
                <ul className="divide-y divide-gray-100">
                  {items.map((lab) => (
                    <li key={lab._id} className="flex items-center justify-between gap-4 py-2 text-sm">
                      <div>
                        <p className="font-medium text-gray-900">{lab.name}</p>
                        {lab.location && <p className="text-gray-500">{lab.location}</p>}
                      </div>
                      <Badge color={RESOURCE_STATUS_COLOR[lab.status] ?? 'gray'}>{lab.status}</Badge>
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
              <QuickActionLink to="/labs" icon="beaker" label="Labs & Rooms" />
              <QuickActionLink to="/labs/approvals" icon="clipboard" label="Lab Approvals" />
              <QuickActionLink to="/labs/reports" icon="chart" label="Lab Utilisation Report" />
            </div>
          </DashboardCard>
        </div>
      </div>
    </div>
  );
}
