import { useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { getBooks } from '@/api/library';
import { Badge, Input, Select, Spinner, ErrorState, EmptyState, Pagination, Button, type SelectOption } from '@/components/ui';
import { ApiError } from '@/types/api';
import { RESOURCE_STATUS_COLOR, BOOK_STATUS_LABEL } from '@/utils/status';
import { useAuthStore } from '@/store/auth';

const STATUS_OPTIONS: SelectOption[] = [
  { value: 'AVAILABLE', label: 'Available' },
  { value: 'BOOKED', label: 'Borrowed' },
  { value: 'CHECKED_OUT', label: 'Checked out' },
  { value: 'MAINTENANCE', label: 'Under repair' },
  { value: 'RETIRED', label: 'Lost' },
];

export function CataloguePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const hasRole = useAuthStore((state) => state.hasRole);

  const page = Number(searchParams.get('page') ?? '1');
  const limit = Number(searchParams.get('limit') ?? '12');
  const search = searchParams.get('search') ?? '';
  const category = searchParams.get('category') ?? '';
  const status = searchParams.get('status') ?? '';

  const [searchInput, setSearchInput] = useState(search);
  const [categoryInput, setCategoryInput] = useState(category);

  const query = useQuery({
    queryKey: ['library', 'books', { page, limit, search, category, status }],
    queryFn: () =>
      getBooks({
        page,
        limit,
        search: search || undefined,
        category: category || undefined,
        status: status || undefined,
      }),
  });

  function updateParams(updates: Record<string, string>) {
    const next = new URLSearchParams(searchParams);
    Object.entries(updates).forEach(([key, value]) => {
      if (value) next.set(key, value);
      else next.delete(key);
    });
    if (!('page' in updates)) next.set('page', '1');
    setSearchParams(next);
  }

  function handleFilterSubmit(e: FormEvent) {
    e.preventDefault();
    updateParams({ search: searchInput, category: categoryInput });
  }

  const books = query.data?.data;
  const meta = query.data?.meta;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Library Catalogue</h1>
          <p className="text-sm text-gray-500">Search and browse books available in the library.</p>
        </div>
        {hasRole('LIBRARIAN', 'ADMIN') && (
          <div className="flex gap-2">
            {hasRole('LIBRARIAN') && (
              <Link to="/library/manage">
                <Button variant="secondary">Manage Catalogue</Button>
              </Link>
            )}
            <Link to="/library/reports">
              <Button variant="secondary">Circulation Report</Button>
            </Link>
          </div>
        )}
      </div>

      <form
        onSubmit={handleFilterSubmit}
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
        <div className="min-w-[160px]">
          <Input
            label="Category"
            placeholder="e.g. Fiction"
            value={categoryInput}
            onChange={(e) => setCategoryInput(e.target.value)}
          />
        </div>
        <div className="min-w-[170px]">
          <Select
            label="Status"
            placeholder="All statuses"
            options={STATUS_OPTIONS}
            value={status}
            onChange={(e) => updateParams({ status: e.target.value })}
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
        <EmptyState title="No books found" description="Try adjusting your search or filters." />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {books.map((book) => (
              <Link
                key={book._id}
                to={`/library/${book._id}`}
                className="flex flex-col gap-2 rounded-lg bg-white p-4 shadow-sm ring-1 ring-gray-200 transition-shadow hover:shadow-md"
              >
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-semibold text-gray-900">{book.name}</h3>
                  <Badge color={RESOURCE_STATUS_COLOR[book.status] ?? 'gray'}>
                    {BOOK_STATUS_LABEL[book.status] ?? book.status}
                  </Badge>
                </div>
                {book.metadata?.author && <p className="text-sm text-gray-500">by {book.metadata.author}</p>}
                {book.metadata?.category && (
                  <div>
                    <Badge color="blue">{book.metadata.category}</Badge>
                  </div>
                )}
                <p className="mt-auto text-sm text-gray-500">
                  {book.availableCopies ?? 0} / {book.totalCopies ?? 0} available
                </p>
              </Link>
            ))}
          </div>
          {meta && (
            <div className="rounded-lg bg-white shadow-sm ring-1 ring-gray-200">
              <Pagination meta={meta} onPageChange={(p) => updateParams({ page: String(p) })} />
            </div>
          )}
        </>
      )}
    </div>
  );
}
