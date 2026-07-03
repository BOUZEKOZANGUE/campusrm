import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  getUsers,
  approveUser,
  rejectUser,
  blockUser,
  unblockUser,
  deleteUser,
  type AccountStatus,
  type AdminUser,
} from '@/api/admin';
import { Badge, Button, Select, Spinner, ErrorState, EmptyState, Table, Pagination, type Column } from '@/components/ui';
import { ROLE_LABELS } from '@/constants/roles';
import { ApiError } from '@/types/api';
import { formatDateTime } from '@/utils/date';
import { toast } from '@/store/toast';

const STATUS_OPTIONS: { value: AccountStatus; label: string }[] = [
  { value: 'PENDING', label: 'Pending approval' },
  { value: 'ACTIVE', label: 'Active' },
  { value: 'BLOCKED', label: 'Blocked' },
  { value: 'ALL', label: 'All accounts' },
];

export function ManageUsersPage() {
  const [status, setStatus] = useState<AccountStatus>('PENDING');
  const [page, setPage] = useState(1);
  const queryClient = useQueryClient();

  const usersQuery = useQuery({
    queryKey: ['admin', 'users', status, page],
    queryFn: () => getUsers({ status, page, limit: 20 }),
  });

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
    void queryClient.invalidateQueries({ queryKey: ['admin', 'users-by-role'] });
  };

  const approveMutation = useMutation({
    mutationFn: approveUser,
    onSuccess: () => {
      toast.success('Account approved.');
      invalidate();
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Unable to approve this account.'),
  });

  const rejectMutation = useMutation({
    mutationFn: rejectUser,
    onSuccess: () => {
      toast.success('Account request rejected.');
      invalidate();
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Unable to reject this account.'),
  });

  const blockMutation = useMutation({
    mutationFn: blockUser,
    onSuccess: () => {
      toast.success('Account blocked.');
      invalidate();
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Unable to block this account.'),
  });

  const unblockMutation = useMutation({
    mutationFn: unblockUser,
    onSuccess: () => {
      toast.success('Account unblocked.');
      invalidate();
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Unable to unblock this account.'),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteUser,
    onSuccess: () => {
      toast.success('Account deleted.');
      invalidate();
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Unable to delete this account.'),
  });

  function handleBlock(user: AdminUser) {
    if (!window.confirm(`Block ${user.fullName}? They will immediately lose access until unblocked.`)) return;
    blockMutation.mutate(user._id);
  }

  function handleDelete(user: AdminUser) {
    if (!window.confirm(`Permanently delete ${user.fullName}'s account? This cannot be undone.`)) return;
    deleteMutation.mutate(user._id);
  }

  const users = usersQuery.data?.data ?? [];
  const meta = usersQuery.data?.meta;

  const columns: Column<AdminUser>[] = [
    { header: 'Name', accessor: (u) => u.fullName },
    { header: 'Email', accessor: (u) => u.email },
    { header: 'Role', accessor: (u) => <Badge color="blue">{ROLE_LABELS[u.role]}</Badge> },
    { header: 'Department', accessor: (u) => u.department ?? '—' },
    { header: 'Requested', accessor: (u) => formatDateTime(u.createdAt) },
    {
      header: 'Status',
      accessor: (u) => {
        if (u.status === 'ACTIVE') return <Badge color="green">Active</Badge>;
        if (u.status === 'BLOCKED') return <Badge color="red">Blocked</Badge>;
        return <Badge color="yellow">Pending</Badge>;
      },
    },
    {
      header: 'Actions',
      accessor: (u) => {
        if (u.status === 'PENDING') {
          return (
            <div className="flex gap-2">
              <Button
                size="sm"
                onClick={() => approveMutation.mutate(u._id)}
                isLoading={approveMutation.isPending && approveMutation.variables === u._id}
              >
                Approve
              </Button>
              <Button
                size="sm"
                variant="danger"
                onClick={() => rejectMutation.mutate(u._id)}
                isLoading={rejectMutation.isPending && rejectMutation.variables === u._id}
              >
                Reject
              </Button>
            </div>
          );
        }

        if (u.status === 'ACTIVE') {
          return (
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="secondary"
                onClick={() => handleBlock(u)}
                isLoading={blockMutation.isPending && blockMutation.variables === u._id}
              >
                Block
              </Button>
              <Button
                size="sm"
                variant="danger"
                onClick={() => handleDelete(u)}
                isLoading={deleteMutation.isPending && deleteMutation.variables === u._id}
              >
                Delete
              </Button>
            </div>
          );
        }

        return (
          <div className="flex gap-2">
            <Button
              size="sm"
              onClick={() => unblockMutation.mutate(u._id)}
              isLoading={unblockMutation.isPending && unblockMutation.variables === u._id}
            >
              Unblock
            </Button>
            <Button
              size="sm"
              variant="danger"
              onClick={() => handleDelete(u)}
              isLoading={deleteMutation.isPending && deleteMutation.variables === u._id}
            >
              Delete
            </Button>
          </div>
        );
      },
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold text-gray-900">Manage Users</h1>
        <p className="text-sm text-gray-500">Review and approve account requests, or browse all users.</p>
      </div>

      <div className="max-w-xs">
        <Select
          label="Filter"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value as AccountStatus);
            setPage(1);
          }}
          options={STATUS_OPTIONS}
        />
      </div>

      {usersQuery.isLoading ? (
        <div className="flex justify-center py-12">
          <Spinner />
        </div>
      ) : usersQuery.isError ? (
        <ErrorState
          message={usersQuery.error instanceof ApiError ? usersQuery.error.message : 'Unable to load users.'}
          onRetry={() => void usersQuery.refetch()}
        />
      ) : users.length === 0 ? (
        <EmptyState
          title={
            status === 'PENDING' ? 'No pending requests' : status === 'BLOCKED' ? 'No blocked accounts' : 'No users found'
          }
          description={
            status === 'PENDING'
              ? 'New account requests awaiting approval will appear here.'
              : status === 'BLOCKED'
                ? 'Accounts you block will appear here until unblocked.'
                : 'Try a different filter.'
          }
        />
      ) : (
        <div className="flex flex-col">
          <Table columns={columns} data={users} rowKey={(u) => u._id} />
          {meta && <Pagination meta={meta} onPageChange={setPage} />}
        </div>
      )}
    </div>
  );
}
