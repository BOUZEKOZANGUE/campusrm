import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { createRoute, getRoutes, removeRoute, updateRoute, type RouteItem, type RoutePayload } from '@/api/bus';
import { Badge, Button, EmptyState, ErrorState, Input, Modal, Spinner, Table, type Column } from '@/components/ui';
import { ApiError } from '@/types/api';
import { toast } from '@/store/toast';
import { useAuthStore } from '@/store/auth';

function splitList(value?: string): string[] | undefined {
  if (!value) return undefined;
  const items = value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
  return items.length > 0 ? items : undefined;
}

const routeFormSchema = z.object({
  name: z.string().trim().min(1, 'Name is required'),
  origin: z.string().trim().min(1, 'Origin is required'),
  destination: z.string().trim().min(1, 'Destination is required'),
  stops: z.string().trim().optional(),
  schedule: z.string().trim().optional(),
});

type RouteFormValues = z.infer<typeof routeFormSchema>;

const EMPTY_ROUTE_FORM: RouteFormValues = { name: '', origin: '', destination: '', stops: '', schedule: '' };

function routeToFormValues(route: RouteItem): RouteFormValues {
  return {
    name: route.name,
    origin: route.origin,
    destination: route.destination,
    stops: route.stops?.join(', ') ?? '',
    schedule: route.schedule?.join(', ') ?? '',
  };
}

function toRoutePayload(values: RouteFormValues): RoutePayload {
  return {
    name: values.name,
    origin: values.origin,
    destination: values.destination,
    stops: splitList(values.stops),
    schedule: splitList(values.schedule),
  };
}

interface RouteFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  route: RouteItem | null;
  onSubmit: (payload: RoutePayload) => void;
  isSubmitting: boolean;
}

function RouteFormModal({ isOpen, onClose, route, onSubmit, isSubmitting }: RouteFormModalProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<RouteFormValues>({ resolver: zodResolver(routeFormSchema) });

  useEffect(() => {
    if (isOpen) reset(route ? routeToFormValues(route) : EMPTY_ROUTE_FORM);
  }, [isOpen, route, reset]);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={route ? 'Edit Route' : 'Add Route'}
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="button" onClick={handleSubmit((values) => onSubmit(toRoutePayload(values)))} isLoading={isSubmitting}>
            {route ? 'Save changes' : 'Add route'}
          </Button>
        </>
      }
    >
      <form className="flex flex-col gap-4">
        <Input label="Name" error={errors.name?.message} {...register('name')} />
        <div className="grid grid-cols-2 gap-4">
          <Input label="Origin" error={errors.origin?.message} {...register('origin')} />
          <Input label="Destination" error={errors.destination?.message} {...register('destination')} />
        </div>
        <Input
          label="Stops (optional, comma-separated)"
          placeholder="Gate, Library, Hostel Block A"
          error={errors.stops?.message}
          {...register('stops')}
        />
        <Input
          label="Schedule (optional, comma-separated)"
          placeholder="08:00, 12:00, 17:00"
          error={errors.schedule?.message}
          {...register('schedule')}
        />
      </form>
    </Modal>
  );
}

export function BusRoutesPage() {
  const queryClient = useQueryClient();
  const [formOpen, setFormOpen] = useState(false);
  const [editingRoute, setEditingRoute] = useState<RouteItem | null>(null);
  const canEdit = useAuthStore((state) => state.user?.role) === 'BUS_MANAGER';

  const query = useQuery({ queryKey: ['bus', 'routes'], queryFn: getRoutes });
  const routes = query.data?.data ?? [];

  const invalidateRoutes = () => void queryClient.invalidateQueries({ queryKey: ['bus', 'routes'] });

  const createMutation = useMutation({
    mutationFn: createRoute,
    onSuccess: () => {
      toast.success('Route added.');
      invalidateRoutes();
      setFormOpen(false);
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Unable to add route.'),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<RoutePayload> }) => updateRoute(id, payload),
    onSuccess: () => {
      toast.success('Route updated.');
      invalidateRoutes();
      setFormOpen(false);
      setEditingRoute(null);
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Unable to update route.'),
  });

  const removeMutation = useMutation({
    mutationFn: removeRoute,
    onSuccess: () => {
      toast.success('Route deactivated.');
      invalidateRoutes();
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Unable to deactivate route.'),
  });

  function handleFormSubmit(payload: RoutePayload) {
    if (editingRoute) {
      updateMutation.mutate({ id: editingRoute._id, payload });
    } else {
      createMutation.mutate(payload);
    }
  }

  function handleDeactivate(route: RouteItem) {
    if (!window.confirm(`Deactivate route "${route.name}"?`)) return;
    removeMutation.mutate(route._id);
  }

  const actionColumn: Column<RouteItem> = {
    header: 'Actions',
    accessor: (r) => (
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          variant="secondary"
          onClick={() => {
            setEditingRoute(r);
            setFormOpen(true);
          }}
        >
          Edit
        </Button>
        <Button
          size="sm"
          variant="danger"
          onClick={() => handleDeactivate(r)}
          disabled={!r.isActive}
          isLoading={removeMutation.isPending && removeMutation.variables === r._id}
        >
          Deactivate
        </Button>
      </div>
    ),
  };

  const columns: Column<RouteItem>[] = [
    { header: 'Name', accessor: (r) => r.name },
    { header: 'Origin', accessor: (r) => r.origin },
    { header: 'Destination', accessor: (r) => r.destination },
    { header: 'Stops', accessor: (r) => r.stops?.join(', ') || '—' },
    { header: 'Schedule', accessor: (r) => r.schedule?.join(', ') || '—' },
    {
      header: 'Status',
      accessor: (r) => <Badge color={r.isActive ? 'green' : 'gray'}>{r.isActive ? 'Active' : 'Inactive'}</Badge>,
    },
    ...(canEdit ? [actionColumn] : []),
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Bus Routes</h1>
          <p className="text-sm text-gray-500">Manage routes used when scheduling trips.</p>
        </div>
        {canEdit && (
          <Button
            onClick={() => {
              setEditingRoute(null);
              setFormOpen(true);
            }}
          >
            Add Route
          </Button>
        )}
      </div>

      {query.isLoading ? (
        <div className="flex justify-center py-12">
          <Spinner />
        </div>
      ) : query.isError ? (
        <ErrorState
          message={query.error instanceof ApiError ? query.error.message : 'Unable to load routes.'}
          onRetry={() => void query.refetch()}
        />
      ) : routes.length === 0 ? (
        <EmptyState title="No routes yet" description="Add a route to start scheduling trips." />
      ) : (
        <Table columns={columns} data={routes} rowKey={(r) => r._id} />
      )}

      <RouteFormModal
        isOpen={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingRoute(null);
        }}
        route={editingRoute}
        onSubmit={handleFormSubmit}
        isSubmitting={createMutation.isPending || updateMutation.isPending}
      />
    </div>
  );
}
