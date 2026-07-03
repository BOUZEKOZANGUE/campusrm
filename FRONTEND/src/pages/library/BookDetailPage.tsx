import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { getBook, requestBorrowBook } from '@/api/library';
import { Badge, Spinner, ErrorState, Button, Input } from '@/components/ui';
import { ApiError } from '@/types/api';
import { RESOURCE_STATUS_COLOR, BOOK_STATUS_LABEL } from '@/utils/status';
import { toDateInputValue } from '@/utils/date';
import { useAuthStore } from '@/store/auth';
import { toast } from '@/store/toast';

const requestFormSchema = z
  .object({
    pickupDate: z.string().min(1, 'Pickup date is required'),
    pickupDeadline: z.string().min(1, 'Last pickup date is required'),
    purpose: z.string().trim().min(1, 'Please tell the librarian why you need this book'),
  })
  .refine((values) => values.pickupDeadline >= values.pickupDate, {
    message: 'The last pickup date must be on or after the pickup date',
    path: ['pickupDeadline'],
  });

type RequestFormValues = z.infer<typeof requestFormSchema>;

function defaultRequestValues(): RequestFormValues {
  const today = toDateInputValue(new Date());
  return { pickupDate: today, pickupDeadline: today, purpose: '' };
}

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

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<RequestFormValues>({ resolver: zodResolver(requestFormSchema), defaultValues: defaultRequestValues() });

  const requestMutation = useMutation({
    mutationFn: (values: RequestFormValues) => requestBorrowBook(id!, values),
    onSuccess: () => {
      toast.success('Request submitted — pending librarian approval.');
      reset(defaultRequestValues());
      void queryClient.invalidateQueries({ queryKey: ['library', 'books'] });
      void queryClient.invalidateQueries({ queryKey: ['library', 'requests', 'me'] });
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : 'Unable to submit this request.');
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
  const isRetired = book.status === 'RETIRED';
  const hasNoCopiesNow = (book.availableCopies ?? 0) <= 0;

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
          <div className="mt-6 border-t border-gray-100 pt-6">
            <h2 className="text-sm font-semibold text-gray-900">Request to borrow this book</h2>
            <p className="mt-1 text-sm text-gray-500">
              Tell the librarian when you plan to come get it — your request will be reviewed before it's approved.
            </p>

            {isRetired ? (
              <p className="mt-4 text-sm text-gray-500">This book is retired and cannot be requested.</p>
            ) : (
              <>
                {hasNoCopiesNow && (
                  <p className="mt-4 text-sm text-yellow-700">
                    No copies are available right now, but you can still submit a request — the librarian will review it as
                    copies become available.
                  </p>
                )}
                <form
                  onSubmit={handleSubmit((values) => requestMutation.mutate(values))}
                  className="mt-4 flex flex-col gap-4"
                >
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Input
                      type="date"
                      label="When will you come pick it up?"
                      min={toDateInputValue(new Date())}
                      error={errors.pickupDate?.message}
                      {...register('pickupDate')}
                    />
                    <Input
                      type="date"
                      label="After which date can you no longer come get it?"
                      error={errors.pickupDeadline?.message}
                      {...register('pickupDeadline')}
                    />
                  </div>
                  <Input
                    label="Why do you need this book?"
                    placeholder="e.g. Required reading for CS301 term project"
                    error={errors.purpose?.message}
                    {...register('purpose')}
                  />
                  <div>
                    <Button type="submit" isLoading={requestMutation.isPending}>
                      Submit request
                    </Button>
                  </div>
                </form>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
