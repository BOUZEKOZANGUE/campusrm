import type { ReactNode } from 'react';
import { Spinner, ErrorState, EmptyState } from '@/components/ui';
import { ApiError } from '@/types/api';

interface QueryListProps<T> {
  isLoading: boolean;
  isError: boolean;
  error?: unknown;
  data: T[] | undefined;
  onRetry: () => void;
  emptyTitle: string;
  emptyDescription?: string;
  errorMessage?: string;
  children: (data: T[]) => ReactNode;
}

/** Renders Spinner / ErrorState / EmptyState for a list-shaped query, or the data via `children`. */
export function QueryList<T>({
  isLoading,
  isError,
  error,
  data,
  onRetry,
  emptyTitle,
  emptyDescription,
  errorMessage,
  children,
}: QueryListProps<T>) {
  if (isLoading) {
    return (
      <div className="flex justify-center py-6">
        <Spinner />
      </div>
    );
  }

  if (isError) {
    return (
      <ErrorState
        message={errorMessage ?? (error instanceof ApiError ? error.message : 'Something went wrong.')}
        onRetry={onRetry}
      />
    );
  }

  if (!data || data.length === 0) {
    return <EmptyState title={emptyTitle} description={emptyDescription} />;
  }

  return <>{children(data)}</>;
}
