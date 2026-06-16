import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getAuditLog, type AuditLogEntry } from '@/api/admin';
import { Badge, Button, Input, Spinner, ErrorState, EmptyState, Table, Pagination, type Column } from '@/components/ui';
import { ApiError } from '@/types/api';
import { formatDateTime } from '@/utils/date';

/** Actions that are considered suspicious — shown with a red badge. */
const FLAGGED: Set<string> = new Set([
  'LOGIN_FAILED',
  'LOGIN_BLOCKED_PENDING',
  'USER_REJECTED',
  'EQUIPMENT_RESTRICTED',
  'PASSWORD_CHANGED',
]);

/** Well-known action types available as quick filters. */
const ACTION_OPTIONS = [
  { value: '',                      label: 'All actions' },
  { value: 'LOGIN_SUCCESS',         label: 'Login success' },
  { value: 'LOGIN_FAILED',          label: 'Login failed' },
  { value: 'LOGIN_BLOCKED_PENDING', label: 'Login blocked' },
  { value: 'LOGOUT',                label: 'Logout' },
  { value: 'USER_REGISTERED',       label: 'User registered' },
  { value: 'USER_APPROVED',         label: 'User approved' },
  { value: 'USER_REJECTED',         label: 'User rejected' },
  { value: 'PASSWORD_CHANGED',      label: 'Password changed' },
  { value: 'LAB_BOOKING_REQUESTED', label: 'Lab booking requested' },
  { value: 'BOOKING_CONFIRMED',     label: 'Booking confirmed' },
  { value: 'BOOKING_REJECTED',      label: 'Booking rejected' },
];

function actionBadgeColor(action: string): 'red' | 'yellow' | 'green' | 'blue' | 'gray' {
  if (FLAGGED.has(action)) return 'red';
  if (action.includes('SUCCESS') || action.includes('APPROVED') || action.includes('CONFIRMED')) return 'green';
  if (action.includes('REQUESTED') || action.includes('REGISTERED')) return 'blue';
  if (action.includes('CANCELLED') || action.includes('REJECTED')) return 'yellow';
  return 'gray';
}

export function AuditLogPage() {
  const [page, setPage]       = useState(1);
  const [search, setSearch]   = useState('');
  const [action, setAction]   = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo]     = useState('');

  const [applied, setApplied] = useState({ search: '', action: '', dateFrom: '', dateTo: '' });

  const applyFilters = () => {
    setApplied({ search, action, dateFrom, dateTo });
    setPage(1);
  };

  const clearFilters = () => {
    setSearch(''); setAction(''); setDateFrom(''); setDateTo('');
    setApplied({ search: '', action: '', dateFrom: '', dateTo: '' });
    setPage(1);
  };

  const logQuery = useQuery({
    queryKey: ['admin', 'audit-log', applied, page],
    queryFn: () => getAuditLog({ page, limit: 25, ...applied }),
  });

  const entries: AuditLogEntry[] = logQuery.data?.data ?? [];
  const meta = logQuery.data?.meta;

  const columns: Column<AuditLogEntry>[] = [
    {
      header: 'Timestamp',
      accessor: (e) => (
        <span className="whitespace-nowrap text-xs text-gray-500">{formatDateTime(e.timestamp)}</span>
      ),
    },
    {
      header: 'Action',
      accessor: (e) => (
        <Badge color={actionBadgeColor(e.action)}>
          {e.action.replaceAll('_', ' ')}
        </Badge>
      ),
    },
    { header: 'Entity',       accessor: (e) => e.entityType },
    {
      header: 'Performed by',
      accessor: (e) => (
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-gray-900">{e.performedBy ?? '—'}</p>
          {e.email && <p className="truncate text-xs text-gray-400">{e.email}</p>}
        </div>
      ),
    },
    { header: 'Role',      accessor: (e) => e.role     ? <span className="text-xs">{e.role.replace(/_/g, ' ')}</span> : <span className="text-gray-300">—</span> },
    { header: 'IP Address', accessor: (e) => e.ipAddress ?? <span className="text-gray-300">—</span> },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold text-gray-900">Audit Log</h1>
        <p className="text-sm text-gray-500">
          Complete, immutable record of every significant action on the platform.
        </p>
      </div>

      {/* Filters */}
      <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Input
            label="Search user"
            placeholder="Name or email…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-gray-700">Action type</label>
            <select
              value={action}
              onChange={(e) => setAction(e.target.value)}
              className="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
            >
              {ACTION_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>
          <Input
            type="date"
            label="From date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
          />
          <Input
            type="date"
            label="To date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
          />
        </div>
        <div className="mt-3 flex gap-2">
          <Button onClick={applyFilters}>Apply filters</Button>
          <Button variant="secondary" onClick={clearFilters}>Clear</Button>
        </div>
      </div>

      {/* Table */}
      {logQuery.isLoading ? (
        <div className="flex justify-center py-12"><Spinner /></div>
      ) : logQuery.isError ? (
        <ErrorState
          message={logQuery.error instanceof ApiError ? logQuery.error.message : 'Unable to load audit log.'}
          onRetry={() => void logQuery.refetch()}
        />
      ) : entries.length === 0 ? (
        <EmptyState title="No entries found" description="Try adjusting your filters." />
      ) : (
        <div className="flex flex-col gap-2">
          {meta && (
            <p className="text-sm text-gray-500">
              {meta.total} {meta.total === 1 ? 'entry' : 'entries'} — page {meta.page} of {meta.totalPages}
            </p>
          )}
          <Table columns={columns} data={entries} rowKey={(e) => e.id} />
          {meta && <Pagination meta={meta} onPageChange={setPage} />}
        </div>
      )}
    </div>
  );
}
