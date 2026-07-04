import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { getPendingReturns, returnBook, denyReturn, type PendingReturn } from '@/api/library';
import { Badge, Button, Input, Modal, Spinner, ErrorState, EmptyState, Table, type Column } from '@/components/ui';
import { ApiError } from '@/types/api';
import { POLL_INTERVAL_MS } from '@/lib/queryClient';
import { formatDateTime } from '@/utils/date';
import { toast } from '@/store/toast';
import { useAuthStore } from '@/store/auth';

const denyFormSchema = z.object({
  reason: z.string().trim().min(1, 'A reason is required'),
});

type DenyFormValues = z.infer<typeof denyFormSchema>;

interface DenyModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (reason: string) => void;
  isSubmitting: boolean;
}

function DenyModal({ isOpen, onClose, onSubmit, isSubmitting }: DenyModalProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<DenyFormValues>({ resolver: zodResolver(denyFormSchema) });

  useEffect(() => {
    if (isOpen) reset({ reason: '' });
  }, [isOpen, reset]);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Deny Return"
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
            Deny
          </Button>
        </>
      }
    >
      <form className="flex flex-col gap-4">
        <Input
          label="Reason"
          placeholder="Why wasn't this return confirmed?"
          error={errors.reason?.message}
          {...register('reason')}
        />
      </form>
    </Modal>
  );
}

export function LibraryReturnsPage() {
  const queryClient = useQueryClient();
  const hasRole = useAuthStore((state) => state.hasRole);
  const canAct = hasRole('LIBRARIAN');
  const [denyTarget, setDenyTarget] = useState<PendingReturn | null>(null);

  const query = useQuery({
    queryKey: ['library', 'returns', 'pending'],
    queryFn: getPendingReturns,
    refetchInterval: POLL_INTERVAL_MS,
  });

  const requests = query.data?.data ?? [];

  const invalidateAll = () => {
    void queryClient.invalidateQueries({ queryKey: ['library', 'returns', 'pending'] });
    void queryClient.invalidateQueries({ queryKey: ['library'] });
  };

  const confirmMutation = useMutation({
    mutationFn: (transactionId: string) => returnBook(transactionId),
    onSuccess: () => {
      toast.success('Return confirmed — the copy is now available again.');
      invalidateAll();
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Unable to confirm this return.'),
  });

  const denyMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) => denyReturn(id, reason),
    onSuccess: () => {
      toast.success('Return request denied.');
      invalidateAll();
      setDenyTarget(null);
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Unable to deny this return.'),
  });

  const columns: Column<PendingReturn>[] = [
    { header: 'Book', accessor: (r) => r.book?.name ?? 'Unknown book' },
    { header: 'Borrower', accessor: (r) => r.user?.fullName ?? 'Unknown' },
    { header: 'Due', accessor: (r) => formatDateTime(r.dueDate) },
    { header: 'Marked returned', accessor: (r) => formatDateTime(r.returnRequestedAt) },
    {
      header: 'Status',
      accessor: () => <Badge color="yellow">Pending confirmation</Badge>,
    },
    ...(canAct
      ? [
          {
            header: 'Actions',
            accessor: (r: PendingReturn) => (
              <div className="flex gap-2">
                <Button
                  size="sm"
                  onClick={() => confirmMutation.mutate(r.transactionId)}
                  isLoading={confirmMutation.isPending && confirmMutation.variables === r.transactionId}
                >
                  Confirm
                </Button>
                <Button size="sm" variant="danger" onClick={() => setDenyTarget(r)}>
                  Deny
                </Button>
              </div>
            ),
          } satisfies Column<PendingReturn>,
        ]
      : []),
  ];

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold text-gray-900">Return Requests</h1>
        <p className="text-sm text-gray-500">
          {canAct
            ? 'Confirm books borrowers have marked as returned before the copy becomes available again.'
            : 'View-only: return requests awaiting the librarian’s confirmation.'}
        </p>
      </div>

      {query.isLoading ? (
        <div className="flex justify-center py-12">
          <Spinner />
        </div>
      ) : query.isError ? (
        <ErrorState
          message={query.error instanceof ApiError ? query.error.message : 'Unable to load return requests.'}
          onRetry={() => void query.refetch()}
        />
      ) : requests.length === 0 ? (
        <EmptyState title="No pending returns" description="Books borrowers mark as returned will appear here." />
      ) : (
        <Table columns={columns} data={requests} rowKey={(r) => r.transactionId} />
      )}

      {canAct && (
        <DenyModal
          isOpen={!!denyTarget}
          onClose={() => setDenyTarget(null)}
          onSubmit={(reason) => {
            if (denyTarget) denyMutation.mutate({ id: denyTarget.transactionId, reason });
          }}
          isSubmitting={denyMutation.isPending}
        />
      )}
    </div>
  );
}
