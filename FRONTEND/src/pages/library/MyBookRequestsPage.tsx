import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { getMyBookRequests, type BookRequest } from '@/api/library';
import { Badge, Table, Spinner, ErrorState, EmptyState, type Column } from '@/components/ui';
import { ApiError } from '@/types/api';
import { formatDate } from '@/utils/date';
import { BOOKING_STATUS_COLOR } from '@/utils/status';
import { POLL_INTERVAL_MS } from '@/lib/queryClient';

export function MyBookRequestsPage() {
  const query = useQuery({
    queryKey: ['library', 'requests', 'me'],
    queryFn: getMyBookRequests,
    refetchInterval: POLL_INTERVAL_MS,
  });

  const columns: Column<BookRequest>[] = [
    {
      header: 'Book',
      accessor: (b) =>
        b.resource ? (
          <Link to={`/library/${b.resource._id}`} className="font-medium text-primary-600 hover:text-primary-700">
            {b.resource.name}
          </Link>
        ) : (
          'Unknown book'
        ),
    },
    { header: 'Pickup by', accessor: (b) => formatDate(b.startTime) },
    { header: 'Last pickup date', accessor: (b) => formatDate(b.endTime) },
    { header: 'Reason', accessor: (b) => b.purpose ?? '—' },
    {
      header: 'Status',
      accessor: (b) => <Badge color={BOOKING_STATUS_COLOR[b.status] ?? 'gray'}>{b.status}</Badge>,
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold text-gray-900">My Book Requests</h1>
        <p className="text-sm text-gray-500">Track the status of the books you've asked to borrow.</p>
      </div>

      {query.isLoading ? (
        <div className="flex justify-center py-12">
          <Spinner />
        </div>
      ) : query.isError ? (
        <ErrorState
          message={query.error instanceof ApiError ? query.error.message : 'Unable to load your requests.'}
          onRetry={() => void query.refetch()}
        />
      ) : !query.data?.data || query.data.data.length === 0 ? (
        <EmptyState title="No requests yet" description="Book borrow requests you submit will appear here." />
      ) : (
        <Table columns={columns} data={query.data.data} rowKey={(b) => b._id} />
      )}
    </div>
  );
}
