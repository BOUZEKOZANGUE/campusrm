import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { getLabs } from '@/api/labs';
import { Badge, Spinner, ErrorState, EmptyState, Button } from '@/components/ui';
import { ApiError } from '@/types/api';
import { RESOURCE_STATUS_COLOR } from '@/utils/status';
import { useAuthStore } from '@/store/auth';

export function LabsListPage() {
  const hasRole = useAuthStore((state) => state.hasRole);
  const query = useQuery({ queryKey: ['labs'], queryFn: getLabs });

  const labs = query.data?.data;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Labs & Rooms</h1>
          <p className="text-sm text-gray-500">View availability and book a lab or practical hall.</p>
        </div>
        <div className="flex gap-2">
          <Link to="/labs/bookings/me">
            <Button variant="secondary">My Bookings</Button>
          </Link>
          {hasRole('LAB_MANAGER', 'ADMIN') && (
            <>
              <Link to="/labs/approvals">
                <Button variant="secondary">Approvals</Button>
              </Link>
              <Link to="/labs/reports">
                <Button variant="secondary">Utilisation Report</Button>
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
          message={query.error instanceof ApiError ? query.error.message : 'Unable to load labs.'}
          onRetry={() => void query.refetch()}
        />
      ) : !labs || labs.length === 0 ? (
        <EmptyState title="No labs found" description="No labs or practical halls have been configured yet." />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {labs.map((lab) => (
            <Link
              key={lab._id}
              to={`/labs/${lab._id}`}
              className="flex flex-col gap-2 rounded-lg bg-white p-4 shadow-sm ring-1 ring-gray-200 transition-shadow hover:shadow-md"
            >
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-semibold text-gray-900">{lab.name}</h3>
                <Badge color={RESOURCE_STATUS_COLOR[lab.status] ?? 'gray'}>{lab.status}</Badge>
              </div>
              {lab.location && <p className="text-sm text-gray-500">{lab.location}</p>}
              {lab.capacity != null && <p className="text-sm text-gray-500">Capacity: {lab.capacity}</p>}
              {lab.description && <p className="mt-auto text-sm text-gray-500">{lab.description}</p>}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
