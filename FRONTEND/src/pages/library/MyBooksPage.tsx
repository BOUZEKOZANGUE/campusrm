import { useQuery } from '@tanstack/react-query';
import { getMyBorrowedBooks, type BorrowedBook } from '@/api/library';
import { Badge, Table, Spinner, ErrorState, EmptyState, type Column } from '@/components/ui';
import { ApiError } from '@/types/api';
import { formatDateTime } from '@/utils/date';

export function MyBooksPage() {
  const query = useQuery({ queryKey: ['library', 'my-books'], queryFn: getMyBorrowedBooks });

  const columns: Column<BorrowedBook>[] = [
    { header: 'Book', accessor: (b) => b.book?.name ?? 'Unknown title' },
    { header: 'Location', accessor: (b) => b.book?.location ?? '—' },
    { header: 'Checked out', accessor: (b) => formatDateTime(b.checkoutDate) },
    { header: 'Due', accessor: (b) => formatDateTime(b.dueDate) },
    {
      header: 'Status',
      accessor: (b) => (
        <Badge color={b.isOverdue ? 'red' : b.status === 'ACTIVE' ? 'blue' : 'gray'}>
          {b.isOverdue ? 'Overdue' : b.status}
        </Badge>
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
