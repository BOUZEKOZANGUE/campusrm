import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  bookLab,
  getLabSchedule,
  type BookingConflictData,
  type LabBooking,
  type SuggestedSlot,
} from '@/api/labs';
import {
  Badge,
  Button,
  Input,
  Spinner,
  ErrorState,
  EmptyState,
  Table,
  type Column,
} from '@/components/ui';
import { ApiError } from '@/types/api';
import { POLL_INTERVAL_MS } from '@/lib/queryClient';
import { BOOKING_STATUS_COLOR, RESOURCE_STATUS_COLOR } from '@/utils/status';
import { formatDateTime, toDateInputValue, toIsoFromLocal, toTimeInputValue } from '@/utils/date';
import { toast } from '@/store/toast';

type ViewMode = 'day' | 'week';

/** Returns the Monday..Sunday range (local) containing the given date. */
function getWeekRange(date: Date): { from: Date; to: Date } {
  const from = new Date(date);
  const dayOfWeek = from.getDay();
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  from.setDate(from.getDate() + diffToMonday);
  from.setHours(0, 0, 0, 0);

  const to = new Date(from);
  to.setDate(to.getDate() + 6);
  to.setHours(23, 59, 59, 999);

  return { from, to };
}

function getDayRange(date: Date): { from: Date; to: Date } {
  const from = new Date(date);
  from.setHours(0, 0, 0, 0);
  const to = new Date(date);
  to.setHours(23, 59, 59, 999);
  return { from, to };
}

const bookingFormSchema = z.object({
  date: z.string().min(1, 'Date is required'),
  startTime: z.string().min(1, 'Start time is required'),
  endTime: z.string().min(1, 'End time is required'),
  purpose: z.string().trim().min(1, 'Purpose is required'),
});

type BookingFormValues = z.infer<typeof bookingFormSchema>;

function defaultFormValues(): BookingFormValues {
  const now = new Date();
  return {
    date: toDateInputValue(now),
    startTime: '',
    endTime: '',
    purpose: '',
  };
}

export function LabDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [viewMode, setViewMode] = useState<ViewMode>('week');
  const [anchorDate, setAnchorDate] = useState(() => toDateInputValue(new Date()));
  const [conflict, setConflict] = useState<BookingConflictData | null>(null);

  const { from, to } = useMemo(() => {
    const anchor = new Date(`${anchorDate}T00:00:00`);
    const range = viewMode === 'day' ? getDayRange(anchor) : getWeekRange(anchor);
    return { from: range.from.toISOString(), to: range.to.toISOString() };
  }, [anchorDate, viewMode]);

  const scheduleQuery = useQuery({
    queryKey: ['labs', 'schedule', id, from, to],
    queryFn: () => getLabSchedule(id!, from, to),
    enabled: !!id,
    refetchInterval: POLL_INTERVAL_MS,
  });

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<BookingFormValues>({ resolver: zodResolver(bookingFormSchema), defaultValues: defaultFormValues() });

  const bookMutation = useMutation({
    mutationFn: (values: BookingFormValues) =>
      bookLab(id!, {
        startTime: toIsoFromLocal(values.date, values.startTime),
        endTime: toIsoFromLocal(values.date, values.endTime),
        purpose: values.purpose,
      }),
    onSuccess: () => {
      toast.success('Booking request submitted and pending approval.');
      setConflict(null);
      reset(defaultFormValues());
      void queryClient.invalidateQueries({ queryKey: ['labs', 'schedule', id] });
      void queryClient.invalidateQueries({ queryKey: ['labs', 'bookings', 'me'] });
    },
    onError: (err) => {
      if (err instanceof ApiError && err.status === 409 && err.data) {
        setConflict(err.data as BookingConflictData);
        toast.error(err.message);
        return;
      }
      setConflict(null);
      toast.error(err instanceof ApiError ? err.message : 'Unable to submit this booking.');
    },
  });

  function handleAlternativeClick(slot: SuggestedSlot) {
    const start = new Date(slot.startTime);
    const end = new Date(slot.endTime);
    setValue('date', toDateInputValue(start));
    setValue('startTime', toTimeInputValue(start));
    setValue('endTime', toTimeInputValue(end));
    setConflict(null);
  }

  useEffect(() => {
    setConflict(null);
  }, [id]);

  const lab = scheduleQuery.data?.data?.lab;
  const bookings = scheduleQuery.data?.data?.bookings;

  const columns: Column<LabBooking>[] = [
    { header: 'Time', accessor: (b) => `${formatDateTime(b.startTime)} – ${formatDateTime(b.endTime)}` },
    { header: 'Purpose', accessor: (b) => b.purpose ?? '—' },
    { header: 'Booked by', accessor: (b) => b.createdBy?.fullName ?? '—' },
    {
      header: 'Status',
      accessor: (b) => <Badge color={BOOKING_STATUS_COLOR[b.status] ?? 'gray'}>{b.status}</Badge>,
    },
  ];

  const isRetired = lab?.status === 'RETIRED';

  if (scheduleQuery.isLoading) {
    return (
      <div className="flex justify-center py-12">
        <Spinner />
      </div>
    );
  }

  if (scheduleQuery.isError || !lab) {
    return (
      <ErrorState
        message={scheduleQuery.error instanceof ApiError ? scheduleQuery.error.message : 'Unable to load this lab.'}
        onRetry={() => void scheduleQuery.refetch()}
      />
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <button
        type="button"
        onClick={() => navigate('/labs')}
        className="self-start text-sm font-medium text-primary-600 hover:text-primary-700"
      >
        &larr; Back to labs
      </button>

      <div className="rounded-lg bg-white p-6 shadow-sm ring-1 ring-gray-200">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-xl font-semibold text-gray-900">{lab.name}</h1>
            {lab.location && <p className="mt-1 text-sm text-gray-500">{lab.location}</p>}
          </div>
          <Badge color={RESOURCE_STATUS_COLOR[lab.status] ?? 'gray'}>{lab.status}</Badge>
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {lab.capacity != null && (
            <div>
              <p className="text-sm text-gray-500">Capacity</p>
              <p className="text-sm font-medium text-gray-900">{lab.capacity}</p>
            </div>
          )}
          {lab.description && (
            <div>
              <p className="text-sm text-gray-500">Description</p>
              <p className="text-sm font-medium text-gray-900">{lab.description}</p>
            </div>
          )}
        </div>
      </div>

      <div className="rounded-lg bg-white p-6 shadow-sm ring-1 ring-gray-200">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Schedule</h2>
            <p className="text-sm text-gray-500">Pending and confirmed bookings for this lab.</p>
          </div>
          <div className="flex flex-wrap items-end gap-3">
            <Input
              type="date"
              label="Date"
              value={anchorDate}
              onChange={(e) => setAnchorDate(e.target.value)}
            />
            <div className="flex gap-1 rounded-md bg-gray-100 p-1">
              <Button
                type="button"
                size="sm"
                variant={viewMode === 'day' ? 'primary' : 'ghost'}
                onClick={() => setViewMode('day')}
              >
                Day
              </Button>
              <Button
                type="button"
                size="sm"
                variant={viewMode === 'week' ? 'primary' : 'ghost'}
                onClick={() => setViewMode('week')}
              >
                Week
              </Button>
            </div>
          </div>
        </div>

        <div className="mt-4">
          {!bookings || bookings.length === 0 ? (
            <EmptyState title="No bookings in this range" description="This lab is free for the selected period." />
          ) : (
            <Table columns={columns} data={bookings} rowKey={(b) => b._id} />
          )}
        </div>
      </div>

      <div className="rounded-lg bg-white p-6 shadow-sm ring-1 ring-gray-200">
        <h2 className="text-lg font-semibold text-gray-900">Book this lab</h2>
        <p className="text-sm text-gray-500">Submit a request — it will be reviewed by the lab manager.</p>

        {isRetired ? (
          <div className="mt-4">
            <EmptyState title="This lab is retired" description="Retired labs cannot be booked." />
          </div>
        ) : (
          <>
            {conflict && (
              <div className="mt-4 rounded-md border border-yellow-200 bg-yellow-50 p-4">
                <p className="text-sm font-medium text-yellow-800">
                  This time slot conflicts with an existing booking or scheduled maintenance.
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
                  <p className="mt-2 text-sm text-yellow-700">No alternative slots were found nearby — try a different date.</p>
                )}
              </div>
            )}

            <form
              onSubmit={handleSubmit((values) => bookMutation.mutate(values))}
              className="mt-4 flex flex-col gap-4"
            >
              <div className="grid gap-4 sm:grid-cols-3">
                <Input type="date" label="Date" error={errors.date?.message} {...register('date')} />
                <Input type="time" label="Start time" error={errors.startTime?.message} {...register('startTime')} />
                <Input type="time" label="End time" error={errors.endTime?.message} {...register('endTime')} />
              </div>
              <Input label="Purpose" placeholder="e.g. Database lab session" error={errors.purpose?.message} {...register('purpose')} />
              <div>
                <Button type="submit" isLoading={bookMutation.isPending}>
                  Submit booking request
                </Button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
