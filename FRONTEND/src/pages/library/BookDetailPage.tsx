import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getBook, borrowBook } from '@/api/library';
import { Badge, Spinner, ErrorState, Button } from '@/components/ui';
import { ApiError } from '@/types/api';
import { RESOURCE_STATUS_COLOR, BOOK_STATUS_LABEL } from '@/utils/status';
import { useAuthStore } from '@/store/auth';
import { toast } from '@/store/toast';

export function BookDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const hasRole = useAuthStore((state) => state.hasRole);

  const query = useQuery({
    queryKey: ['library', 'books', id],
    queryFn: () => getBook(id!),
    enabled: !!id,
  });

  const borrowMutation = useMutation({
    mutationFn: () => borrowBook(id!),
    onSuccess: () => {
      toast.success('Book borrowed successfully.');
      void queryClient.invalidateQueries({ queryKey: ['library', 'books'] });
      void queryClient.invalidateQueries({ queryKey: ['library', 'my-books'] });
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : 'Unable to borrow this book.');
    },
  });

  if (query.isLoading) {
    return (
      <div className="flex justify-center py-12">
        <Spinner />
      </div>
    );
  }

  if (query.isError || !query.data?.data) {
    return (
      <ErrorState
        message={query.error instanceof ApiError ? query.error.message : 'Unable to load this book.'}
        onRetry={() => void query.refetch()}
      />
    );
  }

  const book = query.data.data;
  const canBorrow = hasRole('STUDENT', 'FACULTY', 'STAFF');
  const isUnavailable = book.status === 'RETIRED' || (book.availableCopies ?? 0) <= 0;

  return (
    <div className="flex flex-col gap-6">
      <button
        type="button"
        onClick={() => navigate('/library')}
        className="self-start text-sm font-medium text-primary-600 hover:text-primary-700"
      >
        &larr; Back to catalogue
      </button>

      <div className="rounded-lg bg-white p-6 shadow-sm ring-1 ring-gray-200">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-xl font-semibold text-gray-900">{book.name}</h1>
            {book.metadata?.author && <p className="mt-1 text-sm text-gray-500">by {book.metadata.author}</p>}
          </div>
          <Badge color={RESOURCE_STATUS_COLOR[book.status] ?? 'gray'}>
            {BOOK_STATUS_LABEL[book.status] ?? book.status}
          </Badge>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {book.metadata?.isbn && (
            <div>
              <p className="text-sm text-gray-500">ISBN</p>
              <p className="text-sm font-medium text-gray-900">{book.metadata.isbn}</p>
            </div>
          )}
          {book.metadata?.category && (
            <div>
              <p className="text-sm text-gray-500">Category</p>
              <p className="text-sm font-medium text-gray-900">{book.metadata.category}</p>
            </div>
          )}
          {book.location && (
            <div>
              <p className="text-sm text-gray-500">Location</p>
              <p className="text-sm font-medium text-gray-900">{book.location}</p>
            </div>
          )}
          <div>
            <p className="text-sm text-gray-500">Availability</p>
            <p className="text-sm font-medium text-gray-900">
              {book.availableCopies ?? 0} of {book.totalCopies ?? 0} copies available
            </p>
          </div>
          <div>
            <p className="text-sm text-gray-500">Active borrows</p>
            <p className="text-sm font-medium text-gray-900">{book.activeBorrows}</p>
          </div>
        </div>

        {book.description && (
          <div className="mt-6">
            <p className="text-sm text-gray-500">Description</p>
            <p className="mt-1 text-sm text-gray-700">{book.description}</p>
          </div>
        )}

        {canBorrow && (
          <div className="mt-6">
            <Button onClick={() => borrowMutation.mutate()} isLoading={borrowMutation.isPending} disabled={isUnavailable}>
              {isUnavailable ? 'Unavailable' : 'Borrow this book'}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
