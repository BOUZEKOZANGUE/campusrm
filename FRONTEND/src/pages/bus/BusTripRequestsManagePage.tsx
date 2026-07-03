import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  approveBusTripRequest,
  getAllBusTripRequests,
  openBusTripRequestExport,
  rejectBusTripRequest,
  type BusRequestStatus,
  type BusTripRequest,
} from '@/api/busRequests';
import {
  Badge,
  Button,
  Input,
  Select,
  Modal,
  Spinner,
  ErrorState,
  EmptyState,
  Table,
  type Column,
  type SelectOption,
} from '@/components/ui';
import { ApiError } from '@/types/api';
import { formatDate } from '@/utils/date';
import { toast } from '@/store/toast';

const BUS_REQUEST_STATUS_COLOR: Record<string, 'yellow' | 'green' | 'red' | 'gray'> = {
  PENDING: 'yellow',
  APPROVED: 'green',
  REJECTED: 'red',
};

const STATUS_FILTER_OPTIONS: SelectOption[] = [
  { value: 'ALL', label: 'All statuses' },
  { value: 'PENDING', label: 'Pending' },
  { value: 'APPROVED', label: 'Approved' },
  { value: 'REJECTED', label: 'Rejected' },
];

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
      title="Reject Bus Trip Request"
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

export function BusTripRequestsManagePage() {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<BusRequestStatus | 'ALL'>('PENDING');
  const [rejectTarget, setRejectTarget] = useState<BusTripRequest | null>(null);
  const [exportingId, setExportingId] = useState<string | null>(null);

  const query = useQuery({
    queryKey: ['bus-requests', 'all', statusFilter],
    queryFn: () => getAllBusTripRequests(statusFilter),
  });

  const invalidateAll = () => void queryClient.invalidateQueries({ queryKey: ['bus-requests', 'all'] });

  const approveMutation = useMutation({
    mutationFn: approveBusTripRequest,
    onSuccess: () => {
      toast.success('Request approved.');
      invalidateAll();
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Unable to approve this request.'),
  });

  const rejectMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) => rejectBusTripRequest(id, reason),
    onSuccess: () => {
      toast.success('Request rejected.');
      invalidateAll();
      setRejectTarget(null);
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Unable to reject this request.'),
  });

  async function handleExport(request: BusTripRequest) {
    setExportingId(request._id);
    try {
      await openBusTripRequestExport(request._id);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Unable to export this request.');
    } finally {
      setExportingId(null);
    }
  }

  const columns: Column<BusTripRequest>[] = [
    { header: 'Requester', accessor: (r) => `${r.requesterName} (${r.requesterEmail})` },
    { header: 'Route / Destination', accessor: (r) => (r.route ? `${r.route.origin} → ${r.route.destination}` : `${r.origin} → ${r.destination}`) },
    { header: 'Date', accessor: (r) => formatDate(r.preferredDate) },
    { header: 'Departure', accessor: (r) => r.preferredDepartureTime },
    { header: 'Passengers', accessor: (r) => r.numberOfPassengers },
    { header: 'Purpose', accessor: (r) => r.purpose },
    {
      header: 'Status',
      accessor: (r) => <Badge color={BUS_REQUEST_STATUS_COLOR[r.status] ?? 'gray'}>{r.status}</Badge>,
    },
    {
      header: 'Actions',
      accessor: (r) => (
        <div className="flex flex-wrap gap-2">
          {r.status === 'PENDING' && (
            <>
              <Button
                size="sm"
                onClick={() => approveMutation.mutate(r._id)}
                isLoading={approveMutation.isPending && approveMutation.variables === r._id}
              >
                Approve
              </Button>
              <Button size="sm" variant="danger" onClick={() => setRejectTarget(r)}>
                Reject
              </Button>
            </>
          )}
          <Button size="sm" variant="secondary" onClick={() => void handleExport(r)} isLoading={exportingId === r._id}>
            Export
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Bus Trip Requests</h1>
          <p className="text-sm text-gray-500">Review requests submitted by faculty and export a printable copy for signing.</p>
        </div>
        <div className="w-48">
          <Select
            label="Filter by status"
            options={STATUS_FILTER_OPTIONS}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as BusRequestStatus | 'ALL')}
          />
        </div>
      </div>

      {query.isLoading ? (
        <div className="flex justify-center py-12">
          <Spinner />
        </div>
      ) : query.isError ? (
        <ErrorState
          message={query.error instanceof ApiError ? query.error.message : 'Unable to load bus trip requests.'}
          onRetry={() => void query.refetch()}
        />
      ) : !query.data?.data || query.data.data.length === 0 ? (
        <EmptyState title="No requests" description="Bus trip requests matching this filter will appear here." />
      ) : (
        <Table columns={columns} data={query.data.data} rowKey={(r) => r._id} />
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
