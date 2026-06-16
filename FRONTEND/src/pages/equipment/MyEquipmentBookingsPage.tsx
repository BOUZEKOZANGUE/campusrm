import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { getMyEquipmentBookings, type EquipmentBooking } from '@/api/equipment';
import { Badge, Table, Spinner, ErrorState, EmptyState, type Column } from '@/components/ui';
import { ApiError } from '@/types/api';
import { formatDateTime } from '@/utils/date';
import { BOOKING_STATUS_COLOR } from '@/utils/status';
import { POLL_INTERVAL_MS } from '@/lib/queryClient';

export function MyEquipmentBookingsPage() {
  const query = useQuery({
    queryKey: ['equipment', 'bookings', 'me'],
    queryFn: getMyEquipmentBookings,
    refetchInterval: POLL_INTERVAL_MS,
  });

  const columns: Column<EquipmentBooking>[] = [
    {
      header: 'Equipment',
      accessor: (b) =>
        b.resource ? (
          <Link to={`/equipment/${b.resource._id}`} className="font-medium text-primary-600 hover:text-primary-700">
            {b.resource.name}
          </Link>
        ) : (
          'Unknown item'
        ),
    },
    { header: 'Time', accessor: (b) => `${formatDateTime(b.startTime)} – ${formatDateTime(b.endTime)}` },
    { header: 'Purpose', accessor: (b) => b.purpose ?? '—' },
    {
      header: 'Status',
      accessor: (b) => <Badge color={BOOKING_STATUS_COLOR[b.status] ?? 'gray'}>{b.status}</Badge>,
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold text-gray-900">My Equipment Requests</h1>
        <p className="text-sm text-gray-500">Track the status of your equipment checkout requests.</p>
      </div>

      {query.isLoading ? (
        <div className="flex justify-center py-12">
          <Spinner />
        </div>
      ) : query.isError ? (
        <ErrorState
          message={query.error instanceof ApiError ? query.error.message : 'Unable to load your requests.'}
          onRetry={() => void query.refetch()}
        />
      ) : !query.data?.data || query.data.data.length === 0 ? (
        <EmptyState title="No requests yet" description="Equipment checkout requests you submit will appear here." />
      ) : (
        <Table columns={columns} data={query.data.data} rowKey={(b) => b._id} />
      )}
    </div>
  );
}
