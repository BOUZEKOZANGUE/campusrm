import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getMyBorrowedBooks, requestReturn, type BorrowedBook } from '@/api/library';
import { Badge, Button, Table, Spinner, ErrorState, EmptyState, type Column } from '@/components/ui';
import { ApiError } from '@/types/api';
import { formatDateTime } from '@/utils/date';
import { toast } from '@/store/toast';

const STATUS_LABEL: Record<BorrowedBook['status'], string> = {
  ACTIVE: 'ACTIVE',
  OVERDUE: 'OVERDUE',
  RETURN_PENDING: 'Pending confirmation',
  RETURNED: 'RETURNED',
};

export function MyBooksPage() {
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: ['library', 'my-books'], queryFn: getMyBorrowedBooks });

  const returnMutation = useMutation({
    mutationFn: requestReturn,
    onSuccess: () => {
      toast.success('Marked as returned — the librarian will confirm it.');
      void queryClient.invalidateQueries({ queryKey: ['library', 'my-books'] });
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Unable to mark this book as returned.'),
  });

  function handleMarkReturned(book: BorrowedBook) {
    if (!window.confirm(`Mark "${book.book?.name ?? 'this book'}" as returned? The librarian will need to confirm it.`)) {
      return;
    }
    returnMutation.mutate(book.transactionId);
  }

  const columns: Column<BorrowedBook>[] = [
    { header: 'Book', accessor: (b) => b.book?.name ?? 'Unknown title' },
    { header: 'Location', accessor: (b) => b.book?.location ?? '—' },
    { header: 'Checked out', accessor: (b) => formatDateTime(b.checkoutDate) },
    { header: 'Due', accessor: (b) => formatDateTime(b.dueDate) },
    {
      header: 'Status',
      accessor: (b) => (
        <Badge color={b.status === 'RETURN_PENDING' ? 'yellow' : b.isOverdue ? 'red' : b.status === 'ACTIVE' ? 'blue' : 'gray'}>
          {b.isOverdue && b.status !== 'RETURN_PENDING' ? 'Overdue' : STATUS_LABEL[b.status]}
        </Badge>
      ),
    },
    {
      header: 'Actions',
      accessor: (b) =>
        b.status === 'ACTIVE' || b.status === 'OVERDUE' ? (
          <Button
            size="sm"
            variant="secondary"
            onClick={() => handleMarkReturned(b)}
            isLoading={returnMutation.isPending && returnMutation.variables === b.transactionId}
          >
            Mark as returned
          </Button>
        ) : (
          <span className="text-sm text-gray-500">Awaiting librarian confirmation</span>
        ),
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold text-gray-900">My Books</h1>
        <p className="text-sm text-gray-500">Books you currently have on loan from the library.</p>
      </div>

      {query.isLoading ? (
        <div className="flex justify-center py-12">
          <Spinner />
        </div>
      ) : query.isError ? (
        <ErrorState
          message={query.error instanceof ApiError ? query.error.message : 'Unable to load your books.'}
          onRetry={() => void query.refetch()}
        />
      ) : !query.data?.data || query.data.data.length === 0 ? (
        <EmptyState title="No borrowed books" description="Books you check out from the library will appear here." />
      ) : (
        <Table columns={columns} data={query.data.data} rowKey={(b) => b.transactionId} />
      )}
    </div>
  );
}
