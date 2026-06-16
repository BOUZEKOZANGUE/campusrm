import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  getAvailability,
  getRoutes,
  reserveSeat,
  type AvailabilityRow,
} from '@/api/bus';
import {
  Badge,
  Button,
  EmptyState,
  ErrorState,
  Input,
  Modal,
  Select,
  Spinner,
  Table,
  type Column,
  type SelectOption,
} from '@/components/ui';
import { ApiError } from '@/types/api';
import { POLL_INTERVAL_MS } from '@/lib/queryClient';
import { BOOKING_STATUS_COLOR } from '@/utils/status';
import { formatDateTime, toDateInputValue } from '@/utils/date';
import { toast } from '@/store/toast';

const RESERVABLE_STATUSES = ['PENDING', 'CONFIRMED', 'DELAYED'];

function ReserveSeatModal({
  trip,
  onClose,
  onSubmit,
  isSubmitting,
}: {
  trip: AvailabilityRow | null;
  onClose: () => void;
  onSubmit: (seatNo?: number) => void;
  isSubmitting: boolean;
}) {
  const [seatNo, setSeatNo] = useState('');

  if (!trip) return null;

  function submit() {
    onSubmit(seatNo ? Number(seatNo) : undefined);
  }

  return (
    <Modal
      isOpen={!!trip}
      onClose={onClose}
      title="Reserve a Seat"
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="button" onClick={submit} isLoading={isSubmitting}>
            Reserve
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <p className="text-sm text-gray-600">
          {trip.route ? `${trip.route.origin} → ${trip.route.destination}` : 'Trip'} ·{' '}
          {formatDateTime(trip.startTime)} – {formatDateTime(trip.endTime)}
        </p>
        <Input
          type="number"
          min={1}
          label="Seat number (optional)"
          placeholder="Leave blank for any available seat"
          value={seatNo}
          onChange={(e) => setSeatNo(e.target.value)}
        />
        <p className="text-sm text-gray-500">{trip.seatsAvailable} of {trip.capacity} seats remaining.</p>
      </div>
    </Modal>
  );
}

export function BusAvailabilityPage() {
  const queryClient = useQueryClient();
  const [routeId, setRouteId] = useState('');
  const [date, setDate] = useState(() => toDateInputValue(new Date()));
  const [reserving, setReserving] = useState<AvailabilityRow | null>(null);

  const routesQuery = useQuery({ queryKey: ['bus', 'routes'], queryFn: getRoutes });
  const routes = routesQuery.data?.data ?? [];

  const availabilityQuery = useQuery({
    queryKey: ['bus', 'availability', routeId, date],
    queryFn: () => getAvailability(routeId, date),
    enabled: !!routeId && !!date,
    refetchInterval: POLL_INTERVAL_MS,
  });

  const reserveMutation = useMutation({
    mutationFn: ({ tripId, seatNo }: { tripId: string; seatNo?: number }) => reserveSeat({ tripId, seatNo }),
    onSuccess: () => {
      toast.success('Seat reserved.');
      setReserving(null);
      void queryClient.invalidateQueries({ queryKey: ['bus', 'availability'] });
      void queryClient.invalidateQueries({ queryKey: ['bus', 'bookings', 'me'] });
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Unable to reserve a seat.'),
  });

  const routeOptions: SelectOption[] = routes.map((r) => ({
    value: r._id,
    label: `${r.name} (${r.origin} → ${r.destination})`,
  }));

  const trips = availabilityQuery.data?.data ?? [];

  const columns: Column<AvailabilityRow>[] = [
    {
      header: 'Route',
      accessor: (t) => (t.route ? `${t.route.origin} → ${t.route.destination}` : '—'),
    },
    { header: 'Bus', accessor: (t) => t.bus?.name ?? '—' },
    { header: 'Departure', accessor: (t) => formatDateTime(t.startTime) },
    { header: 'Arrival', accessor: (t) => formatDateTime(t.endTime) },
    {
      header: 'Status',
      accessor: (t) => <Badge color={BOOKING_STATUS_COLOR[t.status] ?? 'gray'}>{t.status}</Badge>,
    },
    {
      header: 'Seats',
      accessor: (t) => (
        <Badge color={t.seatsAvailable <= 0 ? 'red' : 'green'}>
          {t.seatsAvailable} / {t.capacity}
        </Badge>
      ),
    },
    {
      header: 'Action',
      accessor: (t) => (
        <Button
          size="sm"
          onClick={() => setReserving(t)}
          disabled={t.seatsAvailable <= 0 || !RESERVABLE_STATUSES.includes(t.status)}
        >
          {t.seatsAvailable <= 0 ? 'Full' : 'Reserve'}
        </Button>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold text-gray-900">Bus Availability</h1>
        <p className="text-sm text-gray-500">Search scheduled trips by route and date, and reserve a seat.</p>
      </div>

      <div className="flex flex-wrap items-end gap-3 rounded-lg bg-white p-4 shadow-sm ring-1 ring-gray-200">
        <div className="min-w-[260px]">
          <Select label="Route" placeholder="Select a route" options={routeOptions} value={routeId} onChange={(e) => setRouteId(e.target.value)} />
        </div>
        <Input type="date" label="Date" value={date} onChange={(e) => setDate(e.target.value)} />
      </div>

      {routesQuery.isLoading || availabilityQuery.isLoading ? (
        <div className="flex justify-center py-12">
          <Spinner />
        </div>
      ) : availabilityQuery.isError ? (
        <ErrorState
          message={availabilityQuery.error instanceof ApiError ? availabilityQuery.error.message : 'Unable to load availability.'}
          onRetry={() => void availabilityQuery.refetch()}
        />
      ) : routes.length === 0 ? (
        <EmptyState title="No routes configured" description="Bus routes will appear here once they are set up." />
      ) : trips.length === 0 ? (
        <EmptyState title="No trips scheduled" description="No trips are scheduled for this route on the selected date." />
      ) : (
        <Table columns={columns} data={trips} rowKey={(t) => t.tripId} />
      )}

      <ReserveSeatModal
        trip={reserving}
        onClose={() => setReserving(null)}
        onSubmit={(seatNo) => reserving && reserveMutation.mutate({ tripId: reserving.tripId, seatNo })}
        isSubmitting={reserveMutation.isPending}
      />
    </div>
  );
}
