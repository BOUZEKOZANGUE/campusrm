import { useEffect, useState, type FormEvent } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { getBooks, createBook, updateBook, deleteBook, returnBook, type Book, type BookPayload } from '@/api/library';
import {
  Badge,
  Button,
  Input,
  Select,
  Modal,
  Table,
  Pagination,
  Spinner,
  ErrorState,
  EmptyState,
  type Column,
  type SelectOption,
} from '@/components/ui';
import { ApiError } from '@/types/api';
import { RESOURCE_STATUS_COLOR, BOOK_STATUS_LABEL } from '@/utils/status';
import { toast } from '@/store/toast';

const STATUS_OPTIONS: SelectOption[] = [
  { value: 'AVAILABLE', label: 'Available' },
  { value: 'BOOKED', label: 'Borrowed' },
  { value: 'CHECKED_OUT', label: 'Checked out' },
  { value: 'MAINTENANCE', label: 'Under repair' },
  { value: 'RETIRED', label: 'Lost' },
];

const LIMIT = 10;

const bookFormSchema = z.object({
  title: z.string().trim().min(1, 'Title is required'),
  author: z.string().trim().optional(),
  isbn: z.string().trim().optional(),
  category: z.string().trim().optional(),
  totalCopies: z.string().trim().optional(),
  availableCopies: z.string().trim().optional(),
  location: z.string().trim().optional(),
  description: z.string().trim().optional(),
});

type BookFormValues = z.infer<typeof bookFormSchema>;

const EMPTY_FORM_VALUES: BookFormValues = {
  title: '',
  author: '',
  isbn: '',
  category: '',
  totalCopies: '',
  availableCopies: '',
  location: '',
  description: '',
};

function toPayload(values: BookFormValues): BookPayload {
  return {
    title: values.title,
    author: values.author || undefined,
    isbn: values.isbn || undefined,
    category: values.category || undefined,
    location: values.location || undefined,
    description: values.description || undefined,
    totalCopies: values.totalCopies ? Number(values.totalCopies) : undefined,
    availableCopies: values.availableCopies ? Number(values.availableCopies) : undefined,
  };
}

function bookToFormValues(book: Book): BookFormValues {
  return {
    title: book.name,
    author: book.metadata?.author ?? '',
    isbn: book.metadata?.isbn ?? '',
    category: book.metadata?.category ?? '',
    totalCopies: book.totalCopies != null ? String(book.totalCopies) : '',
    availableCopies: book.availableCopies != null ? String(book.availableCopies) : '',
    location: book.location ?? '',
    description: book.description ?? '',
  };
}

interface BookFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  book: Book | null;
  onSubmit: (payload: BookPayload) => void;
  isSubmitting: boolean;
}

function BookFormModal({ isOpen, onClose, book, onSubmit, isSubmitting }: BookFormModalProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<BookFormValues>({ resolver: zodResolver(bookFormSchema) });

  useEffect(() => {
    if (isOpen) reset(book ? bookToFormValues(book) : EMPTY_FORM_VALUES);
  }, [isOpen, book, reset]);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={book ? 'Edit Book' : 'Add Book'}
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="button" onClick={handleSubmit((values) => onSubmit(toPayload(values)))} isLoading={isSubmitting}>
            {book ? 'Save changes' : 'Add book'}
          </Button>
        </>
      }
    >
      <form className="flex flex-col gap-4">
        <Input label="Title" error={errors.title?.message} {...register('title')} />
        <div className="grid grid-cols-2 gap-4">
          <Input label="Author" error={errors.author?.message} {...register('author')} />
          <Input label="ISBN" error={errors.isbn?.message} {...register('isbn')} />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Input label="Category" error={errors.category?.message} {...register('category')} />
          <Input label="Location" error={errors.location?.message} {...register('location')} />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Input type="number" min={0} label="Total copies" error={errors.totalCopies?.message} {...register('totalCopies')} />
          <Input
            type="number"
            min={0}
            label="Available copies"
            error={errors.availableCopies?.message}
            {...register('availableCopies')}
          />
        </div>
        <Input label="Description" error={errors.description?.message} {...register('description')} />
      </form>
    </Modal>
  );
}

const returnFormSchema = z.object({
  transactionId: z.string().trim().min(1, 'Transaction ID is required'),
  condition: z.string().trim().optional(),
});

type ReturnFormValues = z.infer<typeof returnFormSchema>;

interface ReturnModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (transactionId: string, condition?: string) => void;
  isSubmitting: boolean;
}

function ReturnModal({ isOpen, onClose, onSubmit, isSubmitting }: ReturnModalProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ReturnFormValues>({ resolver: zodResolver(returnFormSchema) });

  useEffect(() => {
    if (isOpen) reset({ transactionId: '', condition: '' });
  }, [isOpen, reset]);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Process Return"
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleSubmit((values) => onSubmit(values.transactionId, values.condition || undefined))}
            isLoading={isSubmitting}
          >
            Process return
          </Button>
        </>
      }
    >
      <form className="flex flex-col gap-4">
        <Input
          label="Transaction ID"
          placeholder="Borrow transaction ID"
          error={errors.transactionId?.message}
          {...register('transactionId')}
        />
        <Input
          label="Condition at return (optional)"
          placeholder="e.g. Good, damaged"
          error={errors.condition?.message}
          {...register('condition')}
        />
      </form>
    </Modal>
  );
}

export function ManageBooksPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [status, setStatus] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingBook, setEditingBook] = useState<Book | null>(null);
  const [returnModalOpen, setReturnModalOpen] = useState(false);

  const query = useQuery({
    queryKey: ['library', 'books', 'manage', { page, limit: LIMIT, search, status }],
    queryFn: () => getBooks({ page, limit: LIMIT, search: search || undefined, status: status || undefined }),
  });

  const invalidateBooks = () => {
    void queryClient.invalidateQueries({ queryKey: ['library', 'books'] });
    void queryClient.invalidateQueries({ queryKey: ['library', 'my-books'] });
  };

  const createMutation = useMutation({
    mutationFn: createBook,
    onSuccess: () => {
      toast.success('Book added to the catalogue.');
      invalidateBooks();
      setFormOpen(false);
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Unable to add book.'),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<BookPayload> }) => updateBook(id, payload),
    onSuccess: () => {
      toast.success('Book updated.');
      invalidateBooks();
      setFormOpen(false);
      setEditingBook(null);
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Unable to update book.'),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteBook,
    onSuccess: () => {
      toast.success('Book removed from the catalogue.');
      invalidateBooks();
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Unable to remove book.'),
  });

  const returnMutation = useMutation({
    mutationFn: ({ transactionId, condition }: { transactionId: string; condition?: string }) =>
      returnBook(transactionId, condition),
    onSuccess: () => {
      toast.success('Return processed.');
      invalidateBooks();
      setReturnModalOpen(false);
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Unable to process return.'),
  });

  function handleFormSubmit(payload: BookPayload) {
    if (editingBook) {
      updateMutation.mutate({ id: editingBook._id, payload });
    } else {
      createMutation.mutate(payload);
    }
  }

  function handleSearchSubmit(e: FormEvent) {
    e.preventDefault();
    setPage(1);
    setSearch(searchInput);
  }

  function handleDelete(book: Book) {
    if (!window.confirm(`Remove "${book.name}" from the catalogue?`)) return;
    deleteMutation.mutate(book._id);
  }

  const books = query.data?.data;
  const meta = query.data?.meta;

  const columns: Column<Book>[] = [
    {
      header: 'Title',
      accessor: (b) => (
        <div>
          <p className="font-medium text-gray-900">{b.name}</p>
          {b.metadata?.author && <p className="text-xs text-gray-500">by {b.metadata.author}</p>}
        </div>
      ),
    },
    { header: 'Category', accessor: (b) => b.metadata?.category ?? '—' },
    { header: 'Copies', accessor: (b) => `${b.availableCopies ?? 0} / ${b.totalCopies ?? 0}` },
    {
      header: 'Status',
      accessor: (b) => <Badge color={RESOURCE_STATUS_COLOR[b.status] ?? 'gray'}>{BOOK_STATUS_LABEL[b.status] ?? b.status}</Badge>,
    },
    {
      header: 'Actions',
      accessor: (b) => (
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              setEditingBook(b);
              setFormOpen(true);
            }}
          >
            Edit
          </Button>
          <Button
            size="sm"
            variant="danger"
            onClick={() => handleDelete(b)}
            isLoading={deleteMutation.isPending && deleteMutation.variables === b._id}
          >
            Delete
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Catalogue Management</h1>
          <p className="text-sm text-gray-500">Add, edit, and retire books; process returns from borrowers.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => setReturnModalOpen(true)}>
            Process Return
          </Button>
          <Button
            onClick={() => {
              setEditingBook(null);
              setFormOpen(true);
            }}
          >
            Add Book
          </Button>
        </div>
      </div>

      <form
        onSubmit={handleSearchSubmit}
        className="flex flex-wrap items-end gap-3 rounded-lg bg-white p-4 shadow-sm ring-1 ring-gray-200"
      >
        <div className="min-w-[220px] flex-1">
          <Input
            label="Search"
            placeholder="Title, author, or ISBN"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
        </div>
        <div className="min-w-[170px]">
          <Select
            label="Status"
            placeholder="All statuses"
            options={STATUS_OPTIONS}
            value={status}
            onChange={(e) => {
              setPage(1);
              setStatus(e.target.value);
            }}
          />
        </div>
        <Button type="submit">Search</Button>
      </form>

      {query.isLoading ? (
        <div className="flex justify-center py-12">
          <Spinner />
        </div>
      ) : query.isError ? (
        <ErrorState
          message={query.error instanceof ApiError ? query.error.message : 'Unable to load the catalogue.'}
          onRetry={() => void query.refetch()}
        />
      ) : !books || books.length === 0 ? (
        <EmptyState title="No books found" description="Try adjusting your search, or add a new book." />
      ) : (
        <>
          <Table columns={columns} data={books} rowKey={(b) => b._id} />
          {meta && (
            <div className="rounded-lg bg-white shadow-sm ring-1 ring-gray-200">
              <Pagination meta={meta} onPageChange={setPage} />
            </div>
          )}
        </>
      )}

      <BookFormModal
        isOpen={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingBook(null);
        }}
        book={editingBook}
        onSubmit={handleFormSubmit}
        isSubmitting={createMutation.isPending || updateMutation.isPending}
      />

      <ReturnModal
        isOpen={returnModalOpen}
        onClose={() => setReturnModalOpen(false)}
        onSubmit={(transactionId, condition) => returnMutation.mutate({ transactionId, condition })}
        isSubmitting={returnMutation.isPending}
      />
    </div>
  );
}
