import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  checkinEquipment,
  checkoutEquipment,
  getOverdueEquipmentCheckouts,
  type OverdueCheckout,
} from '@/api/equipment';
import { Badge, Button, Input, Modal, Spinner, ErrorState, EmptyState, Table, type Column } from '@/components/ui';
import { ApiError } from '@/types/api';
import { POLL_INTERVAL_MS } from '@/lib/queryClient';
import { formatDateTime, toIsoFromLocal } from '@/utils/date';
import { toast } from '@/store/toast';

const checkoutFormSchema = z.object({
  bookingId: z.string().trim().min(1, 'Booking ID is required'),
  conditionAtCheckout: z.string().trim().optional(),
  dueDate: z.string().optional(),
  dueTime: z.string().optional(),
  notes: z.string().trim().optional(),
  reminder: z.boolean().optional(),
});

type CheckoutFormValues = z.infer<typeof checkoutFormSchema>;

const EMPTY_CHECKOUT_VALUES: CheckoutFormValues = {
  bookingId: '',
  conditionAtCheckout: '',
  dueDate: '',
  dueTime: '',
  notes: '',
  reminder: false,
};

const checkinFormSchema = z.object({
  conditionAtReturn: z.string().trim().optional(),
  notes: z.string().trim().optional(),
});

type CheckinFormValues = z.infer<typeof checkinFormSchema>;

interface CheckinModalProps {
  isOpen: boolean;
  onClose: () => void;
  checkout: OverdueCheckout | null;
  onSubmit: (values: CheckinFormValues) => void;
  isSubmitting: boolean;
}

function CheckinModal({ isOpen, onClose, checkout, onSubmit, isSubmitting }: CheckinModalProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CheckinFormValues>({ resolver: zodResolver(checkinFormSchema) });

  useEffect(() => {
    if (isOpen) reset({ conditionAtReturn: '', notes: '' });
  }, [isOpen, reset]);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Check In — ${checkout?.resource?.name ?? 'Equipment'}`}
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="button" onClick={handleSubmit(onSubmit)} isLoading={isSubmitting}>
            Confirm check-in
          </Button>
        </>
      }
    >
      <form className="flex flex-col gap-4">
        <Input
          label="Condition at return"
          placeholder="e.g. Good, minor scratches, damaged"
          error={errors.conditionAtReturn?.message}
          {...register('conditionAtReturn')}
        />
        <Input
          label="Notes"
          placeholder="Flag damage or any other observations"
          error={errors.notes?.message}
          {...register('notes')}
        />
      </form>
    </Modal>
  );
}

export function EquipmentCheckoutPage() {
  const queryClient = useQueryClient();
  const [checkinTarget, setCheckinTarget] = useState<OverdueCheckout | null>(null);

  const overdueQuery = useQuery({
    queryKey: ['equipment', 'overdue'],
    queryFn: getOverdueEquipmentCheckouts,
    refetchInterval: POLL_INTERVAL_MS,
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CheckoutFormValues>({ resolver: zodResolver(checkoutFormSchema), defaultValues: EMPTY_CHECKOUT_VALUES });

  const invalidateAll = () => {
    void queryClient.invalidateQueries({ queryKey: ['equipment'] });
    void queryClient.invalidateQueries({ queryKey: ['manager', 'approvals', 'pending'] });
  };

  const checkoutMutation = useMutation({
    mutationFn: checkoutEquipment,
    onSuccess: (result) => {
      toast.success(`Equipment checked out. Checkout ID ${result.data._id}.`);
      reset(EMPTY_CHECKOUT_VALUES);
      invalidateAll();
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Unable to record this checkout.'),
  });

  const checkinMutation = useMutation({
    mutationFn: ({ checkoutId, values }: { checkoutId: string; values: CheckinFormValues }) =>
      checkinEquipment(checkoutId, {
        conditionAtReturn: values.conditionAtReturn || undefined,
        notes: values.notes || undefined,
      }),
    onSuccess: () => {
      toast.success('Equipment checked in.');
      invalidateAll();
      setCheckinTarget(null);
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Unable to record this check-in.'),
  });

  function onCheckoutSubmit(values: CheckoutFormValues) {
    const dueTime = values.dueDate && values.dueTime ? toIsoFromLocal(values.dueDate, values.dueTime) : undefined;
    let notes = values.notes?.trim() || undefined;
    if (values.reminder) {
      notes = notes ? `${notes} [Reminder requested]` : '[Reminder requested]';
    }
    checkoutMutation.mutate({
      bookingId: values.bookingId.trim(),
      dueTime,
      conditionAtCheckout: values.conditionAtCheckout || undefined,
      notes,
    });
  }

  const overdue = overdueQuery.data?.data;

  const columns: Column<OverdueCheckout>[] = [
    { header: 'Equipment', accessor: (c) => c.resource?.name ?? 'Unknown item' },
    { header: 'Borrower', accessor: (c) => c.createdBy?.fullName ?? 'Unknown' },
    { header: 'Due', accessor: (c) => <Badge color="red">Due {formatDateTime(c.dueTime)}</Badge> },
    { header: 'Status', accessor: (c) => <Badge color="red">{c.status}</Badge> },
    {
      header: 'Actions',
      accessor: (c) => (
        <Button size="sm" onClick={() => setCheckinTarget(c)}>
          Check in
        </Button>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold text-gray-900">Equipment Checkout &amp; Check-in</h1>
        <p className="text-sm text-gray-500">Record the handover of an approved request, and check in returned items.</p>
      </div>

      <div className="rounded-lg bg-white p-6 shadow-sm ring-1 ring-gray-200">
        <h2 className="text-lg font-semibold text-gray-900">Check Out Asset</h2>
        <p className="text-sm text-gray-500">
          Enter the booking ID for a confirmed request (shown when you approve it), record the item&apos;s condition, and
          optionally set an expected return time.
        </p>
        <form onSubmit={handleSubmit(onCheckoutSubmit)} className="mt-4 flex flex-col gap-4">
          <Input label="Booking ID" placeholder="Confirmed booking ID" error={errors.bookingId?.message} {...register('bookingId')} />
          <Input
            label="Condition at checkout"
            placeholder="e.g. Good, no visible damage"
            error={errors.conditionAtCheckout?.message}
            {...register('conditionAtCheckout')}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Input type="date" label="Expected return date" error={errors.dueDate?.message} {...register('dueDate')} />
            <Input type="time" label="Expected return time" error={errors.dueTime?.message} {...register('dueTime')} />
          </div>
          <Input label="Notes" placeholder="Any other handover notes" error={errors.notes?.message} {...register('notes')} />
          <label className="flex items-center gap-2 text-sm text-gray-700">
            <input
              type="checkbox"
              className="h-4 w-4 rounded border-gray-300 text-primary-600 focus:ring-primary-600"
              {...register('reminder')}
            />
            Send the borrower a reminder before the due date
          </label>
          <div>
            <Button type="submit" isLoading={checkoutMutation.isPending}>
              Confirm checkout
            </Button>
          </div>
        </form>
      </div>

      <div className="rounded-lg bg-white p-6 shadow-sm ring-1 ring-gray-200">
        <h2 className="text-lg font-semibold text-gray-900">Overdue Checkouts</h2>
        <p className="text-sm text-gray-500">Items past their due time. This list refreshes automatically.</p>

        <div className="mt-4">
          {overdueQuery.isLoading ? (
            <div className="flex justify-center py-12">
              <Spinner />
            </div>
          ) : overdueQuery.isError ? (
            <ErrorState
              message={overdueQuery.error instanceof ApiError ? overdueQuery.error.message : 'Unable to load overdue checkouts.'}
              onRetry={() => void overdueQuery.refetch()}
            />
          ) : !overdue || overdue.length === 0 ? (
            <EmptyState title="Nothing overdue" description="All checked-out equipment is within its due window." />
          ) : (
            <Table columns={columns} data={overdue} rowKey={(c) => c._id} />
          )}
        </div>
      </div>

      <CheckinModal
        isOpen={!!checkinTarget}
        onClose={() => setCheckinTarget(null)}
        checkout={checkinTarget}
        onSubmit={(values) => {
          if (checkinTarget) checkinMutation.mutate({ checkoutId: checkinTarget._id, values });
        }}
        isSubmitting={checkinMutation.isPending}
      />
    </div>
  );
}
