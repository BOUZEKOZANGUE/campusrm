import { useEffect, useState } from 'react';
import { useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  approveLabBooking,
  getLabs,
  getLabSchedule,
  rejectLabBooking,
  type LabBooking,
  type LabResource,
} from '@/api/labs';
import { Badge, Button, Input, Modal, Spinner, ErrorState, EmptyState, Table, type Column } from '@/components/ui';
import { ApiError } from '@/types/api';
import { POLL_INTERVAL_MS } from '@/lib/queryClient';
import { formatDateTime } from '@/utils/date';
import { toast } from '@/store/toast';

interface PendingBooking extends LabBooking {
  lab: LabResource;
}

const rejectFormSchema = z.object({
  reason: z.string().trim().min(1, 'A reason is required'),
});

type RejectFormValues = z.infer<typeof rejectFormSchema>;

interface RejectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (reason: string) => void;
  isSubmitting: boolean;
}

function RejectModal({ isOpen, onClose, onSubmit, isSubmitting }: RejectModalProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<RejectFormValues>({ resolver: zodResolver(rejectFormSchema) });

  useEffect(() => {
    if (isOpen) reset({ reason: '' });
  }, [isOpen, reset]);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Reject Booking"
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="button"
            variant="danger"
            onClick={handleSubmit((values) => onSubmit(values.reason))}
            isLoading={isSubmitting}
          >
            Reject
          </Button>
        </>
      }
    >
      <form className="flex flex-col gap-4">
        <Input label="Reason" placeholder="Why is this booking being rejected?" error={errors.reason?.message} {...register('reason')} />
      </form>
    </Modal>
  );
}

export function LabApprovalsPage() {
  const queryClient = useQueryClient();
  const [rejectTarget, setRejectTarget] = useState<PendingBooking | null>(null);

  const labsQuery = useQuery({ queryKey: ['labs'], queryFn: getLabs });
  const labs = labsQuery.data?.data ?? [];

  const scheduleQueries = useQueries({
    queries: labs.map((lab) => ({
      queryKey: ['labs', 'schedule', lab._id, 'all'],
      queryFn: () => getLabSchedule(lab._id),
      refetchInterval: POLL_INTERVAL_MS,
    })),
  });

  const invalidateAll = () => {
    void queryClient.invalidateQueries({ queryKey: ['labs', 'schedule'] });
    void queryClient.invalidateQueries({ queryKey: ['labs', 'bookings', 'me'] });
  };

  const approveMutation = useMutation({
    mutationFn: approveLabBooking,
    onSuccess: () => {
      toast.success('Booking approved.');
      invalidateAll();
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Unable to approve this booking.'),
  });

  const rejectMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) => rejectLabBooking(id, reason),
    onSuccess: () => {
      toast.success('Booking rejected.');
      invalidateAll();
      setRejectTarget(null);
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Unable to reject this booking.'),
  });

  const isLoading = labsQuery.isLoading || scheduleQueries.some((q) => q.isLoading);
  const isError = labsQuery.isError || scheduleQueries.some((q) => q.isError);

  const pendingBookings: PendingBooking[] = scheduleQueries.flatMap((q) => {
    const schedule = q.data?.data;
    if (!schedule) return [];
    return schedule.bookings
      .filter((b) => b.status === 'PENDING')
      .map((b) => ({ ...b, lab: schedule.lab }));
  });

  const columns: Column<PendingBooking>[] = [
    { header: 'Lab / Room', accessor: (b) => b.lab.name },
    { header: 'Requested by', accessor: (b) => b.createdBy?.fullName ?? 'Unknown' },
    { header: 'Time', accessor: (b) => `${formatDateTime(b.startTime)} – ${formatDateTime(b.endTime)}` },
    { header: 'Purpose', accessor: (b) => b.purpose ?? '—' },
    {
      header: 'Status',
      accessor: (b) => <Badge color="yellow">{b.status}</Badge>,
    },
    {
      header: 'Actions',
      accessor: (b) => (
        <div className="flex gap-2">
          <Button
            size="sm"
            onClick={() => approveMutation.mutate(b._id)}
            isLoading={approveMutation.isPending && approveMutation.variables === b._id}
          >
            Approve
          </Button>
          <Button size="sm" variant="danger" onClick={() => setRejectTarget(b)}>
            Reject
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold text-gray-900">Lab Booking Approvals</h1>
        <p className="text-sm text-gray-500">Review pending lab and room booking requests.</p>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12">
          <Spinner />
        </div>
      ) : isError ? (
        <ErrorState message="Unable to load pending bookings." onRetry={() => void labsQuery.refetch()} />
      ) : pendingBookings.length === 0 ? (
        <EmptyState title="No pending approvals" description="Booking requests awaiting review will appear here." />
      ) : (
        <Table columns={columns} data={pendingBookings} rowKey={(b) => b._id} />
      )}

      <RejectModal
        isOpen={!!rejectTarget}
        onClose={() => setRejectTarget(null)}
        onSubmit={(reason) => {
          if (rejectTarget) rejectMutation.mutate({ id: rejectTarget._id, reason });
        }}
        isSubmitting={rejectMutation.isPending}
      />
    </div>
  );
}
