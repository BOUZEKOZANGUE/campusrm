import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  getEquipmentUsers,
  blockEquipmentAccess,
  unblockEquipmentAccess,
  type EquipmentAccessStatus,
  type EquipmentUser,
} from '@/api/equipmentUsers';
import { Badge, Button, Input, Modal, Select, Spinner, ErrorState, EmptyState, Table, type Column } from '@/components/ui';
import { ROLE_LABELS } from '@/constants/roles';
import { ApiError } from '@/types/api';
import { toast } from '@/store/toast';
import { useAuthStore } from '@/store/auth';

type StatusFilter = EquipmentAccessStatus | 'ALL';

const STATUS_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: 'ALL', label: 'All users' },
  { value: 'ACTIVE', label: 'Active' },
  { value: 'BLOCKED', label: 'Blocked' },
];

const blockFormSchema = z.object({
  reason: z.string().trim().min(1, 'A reason is required'),
});

type BlockFormValues = z.infer<typeof blockFormSchema>;

interface BlockModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (reason: string) => void;
  isSubmitting: boolean;
}

function BlockModal({ isOpen, onClose, onSubmit, isSubmitting }: BlockModalProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<BlockFormValues>({ resolver: zodResolver(blockFormSchema) });

  useEffect(() => {
    if (isOpen) reset({ reason: '' });
  }, [isOpen, reset]);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Block Equipment Access"
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="button"
            variant="danger"
            onClick={handleSubmit((values) => onSubmit(values.reason))}
            isLoading={isSubmitting}
          >
            Block
          </Button>
        </>
      }
    >
      <form className="flex flex-col gap-4">
        <Input
          label="Reason"
          placeholder="e.g. Repeated late returns, damaged equipment"
          error={errors.reason?.message}
          {...register('reason')}
        />
      </form>
    </Modal>
  );
}

export function EquipmentUsersPage() {
  const queryClient = useQueryClient();
  const hasRole = useAuthStore((state) => state.hasRole);
  const canAct = hasRole('EQUIPMENT_MANAGER');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<StatusFilter>('ALL');
  const [blockTarget, setBlockTarget] = useState<EquipmentUser | null>(null);

  const usersQuery = useQuery({
    queryKey: ['equipment', 'users', search, status],
    queryFn: () => getEquipmentUsers({ search: search || undefined, status: status === 'ALL' ? undefined : status }),
  });

  const invalidate = () => void queryClient.invalidateQueries({ queryKey: ['equipment', 'users'] });

  const blockMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) => blockEquipmentAccess(id, reason),
    onSuccess: () => {
      toast.success('User blocked from equipment access.');
      invalidate();
      setBlockTarget(null);
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Unable to block this user.'),
  });

  const unblockMutation = useMutation({
    mutationFn: unblockEquipmentAccess,
    onSuccess: () => {
      toast.success('Equipment access restored.');
      invalidate();
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Unable to unblock this user.'),
  });

  const users = usersQuery.data?.data ?? [];

  const columns: Column<EquipmentUser>[] = [
    { header: 'Name', accessor: (u) => u.fullName },
    { header: 'Email', accessor: (u) => u.email },
    { header: 'Role', accessor: (u) => <Badge color="blue">{ROLE_LABELS[u.role]}</Badge> },
    { header: 'Active checkouts', accessor: (u) => u.activeCheckouts },
    { header: 'Overdue', accessor: (u) => (u.overdueCheckouts > 0 ? <Badge color="red">{u.overdueCheckouts}</Badge> : 0) },
    {
      header: 'Equipment access',
      accessor: (u) =>
        u.equipmentAccess === 'BLOCKED' ? (
          <div>
            <Badge color="red">Blocked</Badge>
            {u.equipmentAccessBlockReason && <p className="mt-1 text-xs text-gray-500">{u.equipmentAccessBlockReason}</p>}
          </div>
        ) : (
          <Badge color="green">Active</Badge>
        ),
    },
    ...(canAct
      ? [
          {
            header: 'Actions',
            accessor: (u: EquipmentUser) =>
              u.equipmentAccess === 'BLOCKED' ? (
                <Button
                  size="sm"
                  onClick={() => unblockMutation.mutate(u._id)}
                  isLoading={unblockMutation.isPending && unblockMutation.variables === u._id}
                >
                  Unblock
                </Button>
              ) : (
                <Button size="sm" variant="danger" onClick={() => setBlockTarget(u)}>
                  Block
                </Button>
              ),
          } satisfies Column<EquipmentUser>,
        ]
      : []),
  ];

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold text-gray-900">Equipment Users</h1>
        <p className="text-sm text-gray-500">
          {canAct ? 'Manage which users may check out equipment.' : 'View-only: users with equipment access.'}
        </p>
      </div>

      <div className="flex flex-wrap items-end gap-4">
        <div className="max-w-xs">
          <Input
            label="Search"
            placeholder="Name or email"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="max-w-xs">
          <Select
            label="Filter"
            value={status}
            onChange={(e) => setStatus(e.target.value as StatusFilter)}
            options={STATUS_OPTIONS}
          />
        </div>
      </div>

      {usersQuery.isLoading ? (
        <div className="flex justify-center py-12">
          <Spinner />
        </div>
      ) : usersQuery.isError ? (
        <ErrorState
          message={usersQuery.error instanceof ApiError ? usersQuery.error.message : 'Unable to load equipment users.'}
          onRetry={() => void usersQuery.refetch()}
        />
      ) : users.length === 0 ? (
        <EmptyState title="No users found" description="Try a different search or filter." />
      ) : (
        <Table columns={columns} data={users} rowKey={(u) => u._id} />
      )}

      {canAct && (
        <BlockModal
          isOpen={!!blockTarget}
          onClose={() => setBlockTarget(null)}
          onSubmit={(reason) => {
            if (blockTarget) blockMutation.mutate({ id: blockTarget._id, reason });
          }}
          isSubmitting={blockMutation.isPending}
        />
      )}
    </div>
  );
}
