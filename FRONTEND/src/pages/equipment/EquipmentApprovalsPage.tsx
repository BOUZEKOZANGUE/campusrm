import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { approveEquipmentBooking, rejectEquipmentBooking } from '@/api/equipment';
import { getPendingApprovals, type PendingApproval } from '@/api/manager';
import { Badge, Button, Input, Modal, Spinner, ErrorState, EmptyState, Table, type Column } from '@/components/ui';
import { ApiError } from '@/types/api';
import { POLL_INTERVAL_MS } from '@/lib/queryClient';
import { formatDateTime } from '@/utils/date';
import { toast } from '@/store/toast';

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
      title="Reject Request"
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
        <Input label="Reason" placeholder="Why is this request being rejected?" error={errors.reason?.message} {...register('reason')} />
      </form>
    </Modal>
  );
}

export function EquipmentApprovalsPage() {
  const queryClient = useQueryClient();
  const [rejectTarget, setRejectTarget] = useState<PendingApproval | null>(null);

  const query = useQuery({
    queryKey: ['manager', 'approvals', 'pending'],
    queryFn: getPendingApprovals,
    refetchInterval: POLL_INTERVAL_MS,
  });

  const requests = (query.data?.data ?? []).filter((b) => b.resource?.type === 'EQUIPMENT');

  const invalidateAll = () => {
    void queryClient.invalidateQueries({ queryKey: ['manager', 'approvals', 'pending'] });
    void queryClient.invalidateQueries({ queryKey: ['equipment'] });
  };

  const approveMutation = useMutation({
    mutationFn: approveEquipmentBooking,
    onSuccess: (result) => {
      toast.success(`Request approved. Booking ID ${result.data._id} — use it on the Checkout page to record handover.`);
      invalidateAll();
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Unable to approve this request.'),
  });

  const rejectMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) => rejectEquipmentBooking(id, reason),
    onSuccess: () => {
      toast.success('Request rejected.');
      invalidateAll();
      setRejectTarget(null);
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Unable to reject this request.'),
  });

  const columns: Column<PendingApproval>[] = [
    { header: 'Equipment', accessor: (b) => b.resource?.name ?? 'Unknown item' },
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
        <h1 className="text-xl font-semibold text-gray-900">Equipment Request Approvals</h1>
        <p className="text-sm text-gray-500">Review pending equipment checkout requests.</p>
      </div>

      {query.isLoading ? (
        <div className="flex justify-center py-12">
          <Spinner />
        </div>
      ) : query.isError ? (
        <ErrorState
          message={query.error instanceof ApiError ? query.error.message : 'Unable to load pending requests.'}
          onRetry={() => void query.refetch()}
        />
      ) : requests.length === 0 ? (
        <EmptyState title="No pending requests" description="Equipment checkout requests awaiting review will appear here." />
      ) : (
        <Table columns={columns} data={requests} rowKey={(b) => b._id} />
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
