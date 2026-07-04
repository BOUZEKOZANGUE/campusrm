import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getMyEquipmentCheckouts, requestEquipmentReturn, type MyCheckout } from '@/api/equipment';
import { Badge, Button, Table, Spinner, ErrorState, EmptyState, type Column } from '@/components/ui';
import { ApiError } from '@/types/api';
import { formatDateTime } from '@/utils/date';
import { toast } from '@/store/toast';

const STATUS_LABEL: Record<MyCheckout['status'], string> = {
  ACTIVE: 'ACTIVE',
  OVERDUE: 'OVERDUE',
  RETURN_PENDING: 'Pending confirmation',
  RETURNED: 'RETURNED',
  LOST: 'LOST',
};

export function MyEquipmentPage() {
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: ['equipment', 'my-checkouts'], queryFn: getMyEquipmentCheckouts });

  const returnMutation = useMutation({
    mutationFn: requestEquipmentReturn,
    onSuccess: () => {
      toast.success('Marked as returned — the equipment manager will confirm it.');
      void queryClient.invalidateQueries({ queryKey: ['equipment', 'my-checkouts'] });
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Unable to mark this item as returned.'),
  });

  function handleMarkReturned(checkout: MyCheckout) {
    if (
      !window.confirm(
        `Mark "${checkout.resource?.name ?? 'this item'}" as returned? The equipment manager will need to confirm it.`
      )
    ) {
      return;
    }
    returnMutation.mutate(checkout.checkoutId);
  }

  const columns: Column<MyCheckout>[] = [
    { header: 'Equipment', accessor: (c) => c.resource?.name ?? 'Unknown item' },
    { header: 'Location', accessor: (c) => c.resource?.location ?? '—' },
    { header: 'Checked out', accessor: (c) => formatDateTime(c.checkoutTime) },
    { header: 'Due', accessor: (c) => formatDateTime(c.dueTime) },
    {
      header: 'Status',
      accessor: (c) => (
        <Badge color={c.status === 'RETURN_PENDING' ? 'yellow' : c.isOverdue ? 'red' : c.status === 'ACTIVE' ? 'blue' : 'gray'}>
          {c.isOverdue && c.status !== 'RETURN_PENDING' ? 'Overdue' : STATUS_LABEL[c.status]}
        </Badge>
      ),
    },
    {
      header: 'Actions',
      accessor: (c) =>
        c.status === 'ACTIVE' || c.status === 'OVERDUE' ? (
          <Button
            size="sm"
            variant="secondary"
            onClick={() => handleMarkReturned(c)}
            isLoading={returnMutation.isPending && returnMutation.variables === c.checkoutId}
          >
            Mark as returned
          </Button>
        ) : (
          <span className="text-sm text-gray-500">Awaiting manager confirmation</span>
        ),
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold text-gray-900">My Equipment</h1>
        <p className="text-sm text-gray-500">Equipment you currently have checked out.</p>
      </div>

      {query.isLoading ? (
        <div className="flex justify-center py-12">
          <Spinner />
        </div>
      ) : query.isError ? (
        <ErrorState
          message={query.error instanceof ApiError ? query.error.message : 'Unable to load your equipment.'}
          onRetry={() => void query.refetch()}
        />
      ) : !query.data?.data || query.data.data.length === 0 ? (
        <EmptyState title="No checked-out equipment" description="Equipment you check out will appear here." />
      ) : (
        <Table columns={columns} data={query.data.data} rowKey={(c) => c.checkoutId} />
      )}
    </div>
  );
}
