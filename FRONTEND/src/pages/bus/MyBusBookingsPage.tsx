import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { cancelBusBooking, getUserBusBookings, type SeatBooking } from '@/api/bus';
import { Badge, Button, Table, Spinner, ErrorState, EmptyState, type Column } from '@/components/ui';
import { ApiError } from '@/types/api';
import { formatDateTime } from '@/utils/date';
import { BOOKING_STATUS_COLOR } from '@/utils/status';
import { useAuthStore } from '@/store/auth';
import { toast } from '@/store/toast';

const CANCELLATION_WINDOW_MS = 2 * 60 * 60 * 1000;

function canCancel(booking: SeatBooking): boolean {
  if (booking.status !== 'CONFIRMED' || !booking.trip) return false;
  return new Date(booking.trip.startTime).getTime() - Date.now() >= CANCELLATION_WINDOW_MS;
}

export function MyBusBookingsPage() {
  const queryClient = useQueryClient();
  const userId = useAuthStore((state) => state.user?.userId) ?? '';

  const query = useQuery({
    queryKey: ['bus', 'bookings', 'me', userId],
    queryFn: () => getUserBusBookings(userId),
    enabled: !!userId,
  });

  const cancelMutation = useMutation({
    mutationFn: cancelBusBooking,
    onSuccess: () => {
      toast.success('Reservation cancelled.');
      void queryClient.invalidateQueries({ queryKey: ['bus', 'bookings', 'me'] });
      void queryClient.invalidateQueries({ queryKey: ['bus', 'availability'] });
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Unable to cancel this reservation.'),
  });

  function handleCancel(booking: SeatBooking) {
    if (!window.confirm('Cancel this reservation?')) return;
    cancelMutation.mutate(booking._id);
  }

  const columns: Column<SeatBooking>[] = [
    { header: 'Route', accessor: (b) => (b.route ? `${b.route.origin} → ${b.route.destination}` : '—') },
    { header: 'Bus', accessor: (b) => b.trip?.resource?.name ?? '—' },
    {
      header: 'Departure / Arrival',
      accessor: (b) => (b.trip ? `${formatDateTime(b.trip.startTime)} – ${formatDateTime(b.trip.endTime)}` : '—'),
    },
    { header: 'Seat', accessor: (b) => b.seatNo ?? '—' },
    {
      header: 'Status',
      accessor: (b) => <Badge color={BOOKING_STATUS_COLOR[b.status] ?? 'gray'}>{b.status}</Badge>,
    },
    {
      header: 'Actions',
      accessor: (b) =>
        canCancel(b) ? (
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
        <h1 className="text-xl font-semibold text-gray-900">My Bus Bookings</h1>
        <p className="text-sm text-gray-500">
          Your seat reservations. Reservations can be cancelled up to 2 hours before departure.
        </p>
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
        <EmptyState title="No reservations yet" description="Seats you reserve will appear here." />
      ) : (
        <Table columns={columns} data={query.data.data} rowKey={(b) => b._id} />
      )}
    </div>
  );
}
