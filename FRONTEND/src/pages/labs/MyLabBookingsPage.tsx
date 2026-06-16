import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { cancelLabBooking, getMyLabBookings, type LabBooking } from '@/api/labs';
import { Badge, Button, Table, Spinner, ErrorState, EmptyState, type Column } from '@/components/ui';
import { ApiError } from '@/types/api';
import { formatDateTime } from '@/utils/date';
import { BOOKING_STATUS_COLOR } from '@/utils/status';
import { toast } from '@/store/toast';

const CANCELLABLE_STATUSES = ['PENDING', 'CONFIRMED'];

export function MyLabBookingsPage() {
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: ['labs', 'bookings', 'me'], queryFn: getMyLabBookings });

  const cancelMutation = useMutation({
    mutationFn: cancelLabBooking,
    onSuccess: () => {
      toast.success('Booking cancelled.');
      void queryClient.invalidateQueries({ queryKey: ['labs', 'bookings', 'me'] });
      void queryClient.invalidateQueries({ queryKey: ['labs', 'schedule'] });
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Unable to cancel this booking.'),
  });

  function handleCancel(booking: LabBooking) {
    if (!window.confirm('Cancel this booking?')) return;
    cancelMutation.mutate(booking._id);
  }

  const columns: Column<LabBooking>[] = [
    { header: 'Lab / Room', accessor: (b) => b.resource?.name ?? 'Unknown resource' },
    { header: 'Time', accessor: (b) => `${formatDateTime(b.startTime)} – ${formatDateTime(b.endTime)}` },
    { header: 'Purpose', accessor: (b) => b.purpose ?? '—' },
    {
      header: 'Status',
      accessor: (b) => <Badge color={BOOKING_STATUS_COLOR[b.status] ?? 'gray'}>{b.status}</Badge>,
    },
    {
      header: 'Actions',
      accessor: (b) =>
        CANCELLABLE_STATUSES.includes(b.status) ? (
          <Button
            size="sm"
            variant="danger"
            onClick={() => handleCancel(b)}
            isLoading={cancelMutation.isPending && cancelMutation.variables === b._id}
          >
            Cancel
          </Button>
        ) : (
          '—'
        ),
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold text-gray-900">My Lab Bookings</h1>
        <p className="text-sm text-gray-500">Your lab and room booking requests.</p>
      </div>

      {query.isLoading ? (
        <div className="flex justify-center py-12">
          <Spinner />
        </div>
      ) : query.isError ? (
        <ErrorState
          message={query.error instanceof ApiError ? query.error.message : 'Unable to load your bookings.'}
          onRetry={() => void query.refetch()}
        />
      ) : !query.data?.data || query.data.data.length === 0 ? (
        <EmptyState title="No bookings yet" description="Lab and room bookings you request will appear here." />
      ) : (
        <Table columns={columns} data={query.data.data} rowKey={(b) => b._id} />
      )}
    </div>
  );
}
