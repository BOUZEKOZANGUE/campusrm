import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  createTrip,
  getBuses,
  getRoutes,
  getTrips,
  logTrip,
  updateTripStatus,
  type SuggestedSlot,
  type Trip,
  type TripConflictData,
  type TripLogPayload,
  type TripPayload,
  type TripStatusPayload,
  type TripStatusUpdate,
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
import { BOOKING_STATUS_COLOR } from '@/utils/status';
import { formatDateTime, toDateInputValue, toTimeInputValue } from '@/utils/date';
import { toast } from '@/store/toast';

const STATUS_OPTIONS: SelectOption[] = [
  { value: 'CONFIRMED', label: 'Confirmed' },
  { value: 'DELAYED', label: 'Delayed' },
  { value: 'CANCELLED', label: 'Cancelled' },
  { value: 'COMPLETED', label: 'Completed' },
];

const tripSchema = z.object({
  busId: z.string().min(1, 'Bus is required'),
  routeId: z.string().min(1, 'Route is required'),
  date: z.string().min(1, 'Date is required'),
  departureTime: z.string().min(1, 'Departure time is required'),
  arrivalTime: z.string().min(1, 'Arrival time is required'),
  override: z.boolean().optional(),
  justification: z.string().trim().optional(),
});

type TripFormValues = z.infer<typeof tripSchema>;

const EMPTY_TRIP_FORM: TripFormValues = {
  busId: '',
  routeId: '',
  date: toDateInputValue(new Date()),
  departureTime: '',
  arrivalTime: '',
  override: false,
  justification: '',
};

interface ScheduleTripModalProps {
  isOpen: boolean;
  onClose: () => void;
  busOptions: SelectOption[];
  routeOptions: SelectOption[];
  conflict: TripConflictData | null;
  onSubmit: (payload: TripPayload) => void;
  isSubmitting: boolean;
}

function ScheduleTripModal({ isOpen, onClose, busOptions, routeOptions, conflict, onSubmit, isSubmitting }: ScheduleTripModalProps) {
  const {
    register,
    handleSubmit,
    reset,
    setValue,
    control,
    formState: { errors },
  } = useForm<TripFormValues>({ resolver: zodResolver(tripSchema), defaultValues: EMPTY_TRIP_FORM });

  useEffect(() => {
    if (isOpen) reset(EMPTY_TRIP_FORM);
  }, [isOpen, reset]);

  const overrideChecked = useWatch({ control, name: 'override' });

  function handleAlternativeClick(slot: SuggestedSlot) {
    const start = new Date(slot.startTime);
    const end = new Date(slot.endTime);
    setValue('date', toDateInputValue(start));
    setValue('departureTime', toTimeInputValue(start));
    setValue('arrivalTime', toTimeInputValue(end));
  }

  function submit(values: TripFormValues) {
    onSubmit({
      busId: values.busId,
      routeId: values.routeId,
      date: values.date,
      departureTime: values.departureTime,
      arrivalTime: values.arrivalTime,
      override: values.override || undefined,
      justification: values.justification || undefined,
    });
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Schedule Trip"
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="button" onClick={handleSubmit(submit)} isLoading={isSubmitting}>
            Schedule
          </Button>
        </>
      }
    >
      <form className="flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-4">
          <Select label="Bus" placeholder="Select a bus" options={busOptions} error={errors.busId?.message} {...register('busId')} />
          <Select label="Route" placeholder="Select a route" options={routeOptions} error={errors.routeId?.message} {...register('routeId')} />
        </div>
        <div className="grid grid-cols-3 gap-4">
          <Input type="date" label="Date" error={errors.date?.message} {...register('date')} />
          <Input type="time" label="Departure" error={errors.departureTime?.message} {...register('departureTime')} />
          <Input type="time" label="Arrival" error={errors.arrivalTime?.message} {...register('arrivalTime')} />
        </div>

        {conflict && (
          <div className="rounded-md border border-yellow-200 bg-yellow-50 p-4">
            <p className="text-sm font-medium text-yellow-800">
              This bus has a conflicting trip or scheduled maintenance during this window.
            </p>
            {conflict.suggestedAlternatives.length > 0 ? (
              <>
                <p className="mt-2 text-sm text-yellow-700">Try one of these available slots instead:</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {conflict.suggestedAlternatives.map((slot, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => handleAlternativeClick(slot)}
                      className="rounded-md bg-white px-3 py-1.5 text-sm font-medium text-yellow-800 ring-1 ring-inset ring-yellow-300 hover:bg-yellow-100"
                    >
                      {formatDateTime(slot.startTime)} – {formatDateTime(slot.endTime)}
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <p className="mt-2 text-sm text-yellow-700">No alternative slots were found nearby — try a different date or bus.</p>
            )}

            <label className="mt-3 flex items-center gap-2 text-sm text-gray-700">
              <input
                type="checkbox"
                className="h-4 w-4 rounded border-gray-300 text-primary-600 focus:ring-primary-600"
                {...register('override')}
              />
              Override this conflict (Resource Manager / Admin)
            </label>
            {overrideChecked && (
              <div className="mt-2">
                <Input
                  label="Justification"
                  placeholder="Reason for overriding this conflict"
                  error={errors.justification?.message}
                  {...register('justification')}
                />
              </div>
            )}
          </div>
        )}
      </form>
    </Modal>
  );
}

const logTripSchema = z.object({
  driverName: z.string().trim().min(1, 'Driver name is required'),
  odometerStart: z.string().min(1, 'Odometer start is required'),
  odometerEnd: z.string().trim().optional(),
  purpose: z.string().trim().optional(),
  departedAt: z.string().trim().optional(),
  returnedAt: z.string().trim().optional(),
});

type LogTripFormValues = z.infer<typeof logTripSchema>;

const EMPTY_LOG_FORM: LogTripFormValues = {
  driverName: '',
  odometerStart: '',
  odometerEnd: '',
  purpose: '',
  departedAt: '',
  returnedAt: '',
};

interface LogTripModalProps {
  trip: Trip | null;
  onClose: () => void;
  onSubmit: (payload: TripLogPayload) => void;
  isSubmitting: boolean;
}

function LogTripModal({ trip, onClose, onSubmit, isSubmitting }: LogTripModalProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<LogTripFormValues>({ resolver: zodResolver(logTripSchema), defaultValues: EMPTY_LOG_FORM });

  useEffect(() => {
    if (trip) reset(EMPTY_LOG_FORM);
  }, [trip, reset]);

  if (!trip) return null;

  function submit(values: LogTripFormValues) {
    onSubmit({
      driverName: values.driverName,
      odometerStart: Number(values.odometerStart),
      odometerEnd: values.odometerEnd ? Number(values.odometerEnd) : undefined,
      purpose: values.purpose || undefined,
      departedAt: values.departedAt ? new Date(values.departedAt).toISOString() : undefined,
      returnedAt: values.returnedAt ? new Date(values.returnedAt).toISOString() : undefined,
    });
  }

  return (
    <Modal
      isOpen={!!trip}
      onClose={onClose}
      title={`Log Trip — ${trip.resource?.name ?? 'Bus'}`}
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="button" onClick={handleSubmit(submit)} isLoading={isSubmitting}>
            Save Log
          </Button>
        </>
      }
    >
      <form className="flex flex-col gap-4">
        <Input label="Driver name" error={errors.driverName?.message} {...register('driverName')} />
        <div className="grid grid-cols-2 gap-4">
          <Input type="number" min={0} label="Odometer start" error={errors.odometerStart?.message} {...register('odometerStart')} />
          <Input type="number" min={0} label="Odometer end (optional)" error={errors.odometerEnd?.message} {...register('odometerEnd')} />
        </div>
        <Input label="Purpose (optional)" error={errors.purpose?.message} {...register('purpose')} />
        <div className="grid grid-cols-2 gap-4">
          <Input type="datetime-local" label="Departed at (optional)" error={errors.departedAt?.message} {...register('departedAt')} />
          <Input type="datetime-local" label="Returned at (optional)" error={errors.returnedAt?.message} {...register('returnedAt')} />
        </div>
      </form>
    </Modal>
  );
}

const statusSchema = z.object({
  status: z.enum(['CONFIRMED', 'DELAYED', 'CANCELLED', 'COMPLETED']),
  reason: z.string().trim().optional(),
});

type StatusFormValues = z.infer<typeof statusSchema>;

interface UpdateStatusModalProps {
  trip: Trip | null;
  onClose: () => void;
  onSubmit: (payload: TripStatusPayload) => void;
  isSubmitting: boolean;
}

function UpdateStatusModal({ trip, onClose, onSubmit, isSubmitting }: UpdateStatusModalProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<StatusFormValues>({ resolver: zodResolver(statusSchema), defaultValues: { status: 'CONFIRMED', reason: '' } });

  useEffect(() => {
    if (trip) reset({ status: trip.status as TripStatusUpdate, reason: '' });
  }, [trip, reset]);

  if (!trip) return null;

  function submit(values: StatusFormValues) {
    onSubmit({ status: values.status, reason: values.reason || undefined });
  }

  return (
    <Modal
      isOpen={!!trip}
      onClose={onClose}
      title={`Update Trip Status — ${trip.resource?.name ?? 'Bus'}`}
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="button" onClick={handleSubmit(submit)} isLoading={isSubmitting}>
            Update
          </Button>
        </>
      }
    >
      <form className="flex flex-col gap-4">
        <p className="text-sm text-gray-500">
          Marking a trip as delayed or cancelled notifies all passengers with a confirmed seat.
        </p>
        <Select label="Status" options={STATUS_OPTIONS} error={errors.status?.message} {...register('status')} />
        <Input label="Reason (optional)" error={errors.reason?.message} {...register('reason')} />
      </form>
    </Modal>
  );
}

export function BusTripsPage() {
  const queryClient = useQueryClient();
  const [routeFilter, setRouteFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [conflict, setConflict] = useState<TripConflictData | null>(null);
  const [loggingTrip, setLoggingTrip] = useState<Trip | null>(null);
  const [statusTrip, setStatusTrip] = useState<Trip | null>(null);

  const busesQuery = useQuery({ queryKey: ['bus', 'buses'], queryFn: getBuses });
  const routesQuery = useQuery({ queryKey: ['bus', 'routes'], queryFn: getRoutes });
  const tripsQuery = useQuery({
    queryKey: ['bus', 'trips', routeFilter, dateFilter],
    queryFn: () => getTrips({ routeId: routeFilter || undefined, date: dateFilter || undefined }),
  });

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['bus', 'trips'] });
    void queryClient.invalidateQueries({ queryKey: ['bus', 'availability'] });
  };

  const scheduleMutation = useMutation({
    mutationFn: createTrip,
    onSuccess: () => {
      toast.success('Trip scheduled.');
      setConflict(null);
      setScheduleOpen(false);
      invalidate();
    },
    onError: (err) => {
      if (err instanceof ApiError && err.status === 409 && err.data) {
        setConflict(err.data as TripConflictData);
        toast.error(err.message);
        return;
      }
      toast.error(err instanceof ApiError ? err.message : 'Unable to schedule this trip.');
    },
  });

  const logMutation = useMutation({
    mutationFn: ({ tripId, payload }: { tripId: string; payload: TripLogPayload }) => logTrip(tripId, payload),
    onSuccess: () => {
      toast.success('Trip log recorded.');
      setLoggingTrip(null);
      invalidate();
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Unable to record this trip log.'),
  });

  const statusMutation = useMutation({
    mutationFn: ({ tripId, payload }: { tripId: string; payload: TripStatusPayload }) => updateTripStatus(tripId, payload),
    onSuccess: () => {
      toast.success('Trip status updated.');
      setStatusTrip(null);
      invalidate();
      void queryClient.invalidateQueries({ queryKey: ['bus', 'bookings'] });
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Unable to update trip status.'),
  });

  const busOptions: SelectOption[] = (busesQuery.data?.data ?? [])
    .filter((b) => b.status !== 'RETIRED')
    .map((b) => ({ value: b._id, label: `${b.name} (${b.capacity ?? '—'} seats)` }));

  const routeOptions: SelectOption[] = (routesQuery.data?.data ?? []).map((r) => ({
    value: r._id,
    label: `${r.name} (${r.origin} → ${r.destination})`,
  }));

  const trips = tripsQuery.data?.data ?? [];

  const columns: Column<Trip>[] = [
    { header: 'Route', accessor: (t) => (t.route ? `${t.route.origin} → ${t.route.destination}` : '—') },
    { header: 'Bus', accessor: (t) => t.resource?.name ?? '—' },
    { header: 'Departure', accessor: (t) => formatDateTime(t.startTime) },
    { header: 'Arrival', accessor: (t) => formatDateTime(t.endTime) },
    {
      header: 'Status',
      accessor: (t) => <Badge color={BOOKING_STATUS_COLOR[t.status] ?? 'gray'}>{t.status}</Badge>,
    },
    {
      header: 'Actions',
      accessor: (t) => (
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" onClick={() => setLoggingTrip(t)}>
            Log Trip
          </Button>
          <Button size="sm" variant="secondary" onClick={() => setStatusTrip(t)}>
            Update Status
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Bus Trips</h1>
          <p className="text-sm text-gray-500">Schedule trips, record driver/odometer logs, and update trip status.</p>
        </div>
        <Button
          onClick={() => {
            setConflict(null);
            setScheduleOpen(true);
          }}
        >
          Schedule Trip
        </Button>
      </div>

      <div className="flex flex-wrap items-end gap-3 rounded-lg bg-white p-4 shadow-sm ring-1 ring-gray-200">
        <div className="min-w-[260px]">
          <Select label="Route" placeholder="All routes" options={routeOptions} value={routeFilter} onChange={(e) => setRouteFilter(e.target.value)} />
        </div>
        <Input type="date" label="Date" value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} />
      </div>

      {tripsQuery.isLoading || busesQuery.isLoading || routesQuery.isLoading ? (
        <div className="flex justify-center py-12">
          <Spinner />
        </div>
      ) : tripsQuery.isError ? (
        <ErrorState
          message={tripsQuery.error instanceof ApiError ? tripsQuery.error.message : 'Unable to load trips.'}
          onRetry={() => void tripsQuery.refetch()}
        />
      ) : trips.length === 0 ? (
        <EmptyState title="No trips found" description="Schedule a trip, or adjust your filters." />
      ) : (
        <Table columns={columns} data={trips} rowKey={(t) => t._id} />
      )}

      <ScheduleTripModal
        isOpen={scheduleOpen}
        onClose={() => {
          setScheduleOpen(false);
          setConflict(null);
        }}
        busOptions={busOptions}
        routeOptions={routeOptions}
        conflict={conflict}
        onSubmit={(payload) => scheduleMutation.mutate(payload)}
        isSubmitting={scheduleMutation.isPending}
      />

      <LogTripModal
        trip={loggingTrip}
        onClose={() => setLoggingTrip(null)}
        onSubmit={(payload) => loggingTrip && logMutation.mutate({ tripId: loggingTrip._id, payload })}
        isSubmitting={logMutation.isPending}
      />

      <UpdateStatusModal
        trip={statusTrip}
        onClose={() => setStatusTrip(null)}
        onSubmit={(payload) => statusTrip && statusMutation.mutate({ tripId: statusTrip._id, payload })}
        isSubmitting={statusMutation.isPending}
      />
    </div>
  );
}
