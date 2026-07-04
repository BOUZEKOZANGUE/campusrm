import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { getEquipmentList } from '@/api/equipment';
import { Badge, Spinner, ErrorState, EmptyState, Button } from '@/components/ui';
import { ApiError } from '@/types/api';
import { RESOURCE_STATUS_COLOR } from '@/utils/status';
import { useAuthStore } from '@/store/auth';

export function EquipmentListPage() {
  const hasRole = useAuthStore((state) => state.hasRole);
  const query = useQuery({ queryKey: ['equipment'], queryFn: getEquipmentList });

  const items = query.data?.data;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Equipment</h1>
          <p className="text-sm text-gray-500">Browse the equipment inventory and request a checkout.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/equipment/bookings/me">
            <Button variant="secondary">My Requests</Button>
          </Link>
          {hasRole('EQUIPMENT_MANAGER', 'ADMIN') && (
            <>
              <Link to="/equipment/approvals">
                <Button variant="secondary">Approvals</Button>
              </Link>
              <Link to="/equipment/returns">
                <Button variant="secondary">Return Requests</Button>
              </Link>
              <Link to="/equipment/users">
                <Button variant="secondary">Equipment Users</Button>
              </Link>
              <Link to="/equipment/reports/usage">
                <Button variant="secondary">Usage Report</Button>
              </Link>
            </>
          )}
        </div>
      </div>

      {query.isLoading ? (
        <div className="flex justify-center py-12">
          <Spinner />
        </div>
      ) : query.isError ? (
        <ErrorState
          message={query.error instanceof ApiError ? query.error.message : 'Unable to load equipment.'}
          onRetry={() => void query.refetch()}
        />
      ) : !items || items.length === 0 ? (
        <EmptyState title="No equipment found" description="No equipment items have been added to the inventory yet." />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {items.map((item) => (
            <Link
              key={item._id}
              to={`/equipment/${item._id}`}
              className="flex flex-col gap-2 rounded-lg bg-white p-4 shadow-sm ring-1 ring-gray-200 transition-shadow hover:shadow-md"
            >
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-semibold text-gray-900">{item.name}</h3>
                <Badge color={RESOURCE_STATUS_COLOR[item.liveStatus] ?? 'gray'}>{item.liveStatus}</Badge>
              </div>
              {item.location && <p className="text-sm text-gray-500">{item.location}</p>}
              {item.description && <p className="mt-auto text-sm text-gray-500">{item.description}</p>}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
