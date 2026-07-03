import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  completeBusMaintenance,
  createBus,
  getBuses,
  removeBus,
  scheduleBusMaintenance,
  updateBus,
  type Bus,
  type BusMaintenancePayload,
  type BusPayload,
  type MaintenancePriority,
} from '@/api/bus';
import {
  Badge,
  Button,
  EmptyState,
  ErrorState,
  Input,
  Modal,
  Select,
  Spinner,
  Table,
  type Column,
  type SelectOption,
} from '@/components/ui';
import { ApiError } from '@/types/api';
import { RESOURCE_STATUS_COLOR } from '@/utils/status';
import { toast } from '@/store/toast';
import { useAuthStore } from '@/store/auth';

const PRIORITY_OPTIONS: SelectOption[] = [
  { value: 'LOW', label: 'Low' },
  { value: 'MEDIUM', label: 'Medium' },
  { value: 'HIGH', label: 'High' },
  { value: 'CRITICAL', label: 'Critical' },
];

const busFormSchema = z.object({
  name: z.string().trim().min(1, 'Name is required'),
  capacity: z.string().min(1, 'Capacity is required'),
  location: z.string().trim().optional(),
  description: z.string().trim().optional(),
});

type BusFormValues = z.infer<typeof busFormSchema>;

const EMPTY_BUS_FORM: BusFormValues = { name: '', capacity: '', location: '', description: '' };

function busToFormValues(bus: Bus): BusFormValues {
  return {
    name: bus.name,
    capacity: bus.capacity != null ? String(bus.capacity) : '',
    location: bus.location ?? '',
    description: bus.description ?? '',
  };
}

function toBusPayload(values: BusFormValues): BusPayload {
  return {
    name: values.name,
    capacity: Number(values.capacity),
    location: values.location || undefined,
    description: values.description || undefined,
  };
}

interface BusFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  bus: Bus | null;
  onSubmit: (payload: BusPayload) => void;
  isSubmitting: boolean;
}

function BusFormModal({ isOpen, onClose, bus, onSubmit, isSubmitting }: BusFormModalProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<BusFormValues>({ resolver: zodResolver(busFormSchema) });

  useEffect(() => {
    if (isOpen) reset(bus ? busToFormValues(bus) : EMPTY_BUS_FORM);
  }, [isOpen, bus, reset]);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={bus ? 'Edit Bus' : 'Add Bus'}
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="button" onClick={handleSubmit((values) => onSubmit(toBusPayload(values)))} isLoading={isSubmitting}>
            {bus ? 'Save changes' : 'Add bus'}
          </Button>
        </>
      }
    >
      <form className="flex flex-col gap-4">
        <Input label="Name" error={errors.name?.message} {...register('name')} />
        <div className="grid grid-cols-2 gap-4">
          <Input type="number" min={1} label="Capacity" error={errors.capacity?.message} {...register('capacity')} />
          <Input label="Location" error={errors.location?.message} {...register('location')} />
        </div>
        <Input label="Description (optional)" error={errors.description?.message} {...register('description')} />
      </form>
    </Modal>
  );
}

const maintenanceSchema = z.object({
  type: z.string().trim().optional(),
  description: z.string().trim().optional(),
  scheduledDate: z.string().min(1, 'Scheduled date is required'),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']).optional(),
  assignedTo: z.string().trim().optional(),
  notes: z.string().trim().optional(),
});

type MaintenanceFormValues = z.infer<typeof maintenanceSchema>;

interface ScheduleMaintenanceModalProps {
  isOpen: boolean;
  onClose: () => void;
  bus: Bus | null;
  onSubmit: (payload: BusMaintenancePayload) => void;
  isSubmitting: boolean;
}

function ScheduleMaintenanceModal({ isOpen, onClose, bus, onSubmit, isSubmitting }: ScheduleMaintenanceModalProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<MaintenanceFormValues>({
    resolver: zodResolver(maintenanceSchema),
    defaultValues: { type: '', description: '', scheduledDate: '', priority: 'MEDIUM', assignedTo: '', notes: '' },
  });

  useEffect(() => {
    if (isOpen) reset({ type: '', description: '', scheduledDate: '', priority: 'MEDIUM', assignedTo: '', notes: '' });
  }, [isOpen, reset]);

  if (!bus) return null;

  function submit(values: MaintenanceFormValues) {
    onSubmit({
      type: values.type || undefined,
      description: values.description || undefined,
      scheduledDate: new Date(values.scheduledDate).toISOString(),
      priority: (values.priority || undefined) as MaintenancePriority | undefined,
      assignedTo: values.assignedTo || undefined,
      notes: values.notes || undefined,
    });
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Schedule Maintenance — ${bus.name}`}
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="button" onClick={handleSubmit(submit)} isLoading={isSubmitting}>
            Schedule
          </Button>
        </>
      }
    >
      <form className="flex flex-col gap-4">
        <p className="text-sm text-gray-500">
          The bus will be marked unavailable for booking while this maintenance is open.
        </p>
        <div className="grid grid-cols-2 gap-4">
          <Input label="Type (optional)" placeholder="e.g. Service" error={errors.type?.message} {...register('type')} />
          <Select label="Priority" options={PRIORITY_OPTIONS} {...register('priority')} />
        </div>
        <Input type="datetime-local" label="Scheduled date" error={errors.scheduledDate?.message} {...register('scheduledDate')} />
        <Input label="Description (optional)" error={errors.description?.message} {...register('description')} />
        <Input label="Assigned to (optional)" error={errors.assignedTo?.message} {...register('assignedTo')} />
        <Input label="Notes (optional)" error={errors.notes?.message} {...register('notes')} />
      </form>
    </Modal>
  );
}

const completeSchema = z.object({
  maintenanceLogId: z.string().trim().min(1, 'Maintenance log ID is required'),
  resolutionNotes: z.string().trim().optional(),
});

type CompleteFormValues = z.infer<typeof completeSchema>;

export function BusFleetPage() {
  const queryClient = useQueryClient();
  const [formOpen, setFormOpen] = useState(false);
  const [editingBus, setEditingBus] = useState<Bus | null>(null);
  const [maintenanceBus, setMaintenanceBus] = useState<Bus | null>(null);
  const canEdit = useAuthStore((state) => state.user?.role) === 'BUS_MANAGER';

  const query = useQuery({ queryKey: ['bus', 'buses'], queryFn: getBuses });
  const buses = query.data?.data ?? [];

  const invalidateBuses = () => void queryClient.invalidateQueries({ queryKey: ['bus', 'buses'] });

  const createMutation = useMutation({
    mutationFn: createBus,
    onSuccess: () => {
      toast.success('Bus added to the fleet.');
      invalidateBuses();
      setFormOpen(false);
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Unable to add bus.'),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<BusPayload> }) => updateBus(id, payload),
    onSuccess: () => {
      toast.success('Bus updated.');
      invalidateBuses();
      setFormOpen(false);
      setEditingBus(null);
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Unable to update bus.'),
  });

  const retireMutation = useMutation({
    mutationFn: removeBus,
    onSuccess: () => {
      toast.success('Bus retired.');
      invalidateBuses();
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Unable to retire bus.'),
  });

  const maintenanceMutation = useMutation({
    mutationFn: ({ busId, payload }: { busId: string; payload: BusMaintenancePayload }) => scheduleBusMaintenance(busId, payload),
    onSuccess: (res) => {
      toast.success(`Maintenance scheduled. Log ID: ${res.data._id}`);
      invalidateBuses();
      setMaintenanceBus(null);
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Unable to schedule maintenance.'),
  });

  const completeMutation = useMutation({
    mutationFn: ({ id, resolutionNotes }: { id: string; resolutionNotes?: string }) => completeBusMaintenance(id, resolutionNotes),
    onSuccess: () => {
      toast.success('Maintenance marked resolved.');
      invalidateBuses();
      completeForm.reset({ maintenanceLogId: '', resolutionNotes: '' });
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Unable to complete maintenance.'),
  });

  const completeForm = useForm<CompleteFormValues>({
    resolver: zodResolver(completeSchema),
    defaultValues: { maintenanceLogId: '', resolutionNotes: '' },
  });

  function handleFormSubmit(payload: BusPayload) {
    if (editingBus) {
      updateMutation.mutate({ id: editingBus._id, payload });
    } else {
      createMutation.mutate(payload);
    }
  }

  function handleRetire(bus: Bus) {
    if (!window.confirm(`Retire "${bus.name}"? It will no longer be available for booking.`)) return;
    retireMutation.mutate(bus._id);
  }

  const actionColumn: Column<Bus> = {
    header: 'Actions',
    accessor: (b) => (
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          variant="secondary"
          onClick={() => {
            setEditingBus(b);
            setFormOpen(true);
          }}
        >
          Edit
        </Button>
        <Button size="sm" variant="secondary" onClick={() => setMaintenanceBus(b)} disabled={b.status === 'RETIRED'}>
          Maintenance
        </Button>
        <Button
          size="sm"
          variant="danger"
          onClick={() => handleRetire(b)}
          disabled={b.status === 'RETIRED'}
          isLoading={retireMutation.isPending && retireMutation.variables === b._id}
        >
          Retire
        </Button>
      </div>
    ),
  };

  const columns: Column<Bus>[] = [
    { header: 'Name', accessor: (b) => b.name },
    { header: 'Capacity', accessor: (b) => b.capacity ?? '—' },
    { header: 'Location', accessor: (b) => b.location ?? '—' },
    {
      header: 'Status',
      accessor: (b) => <Badge color={RESOURCE_STATUS_COLOR[b.status] ?? 'gray'}>{b.status}</Badge>,
    },
    ...(canEdit ? [actionColumn] : []),
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Bus Fleet</h1>
          <p className="text-sm text-gray-500">Manage buses, and schedule or complete maintenance.</p>
        </div>
        {canEdit && (
          <Button
            onClick={() => {
              setEditingBus(null);
              setFormOpen(true);
            }}
          >
            Add Bus
          </Button>
        )}
      </div>

      {query.isLoading ? (
        <div className="flex justify-center py-12">
          <Spinner />
        </div>
      ) : query.isError ? (
        <ErrorState
          message={query.error instanceof ApiError ? query.error.message : 'Unable to load the fleet.'}
          onRetry={() => void query.refetch()}
        />
      ) : buses.length === 0 ? (
        <EmptyState title="No buses yet" description="Add a bus to start scheduling trips." />
      ) : (
        <Table columns={columns} data={buses} rowKey={(b) => b._id} />
      )}

      {canEdit && <div className="rounded-lg bg-white p-4 shadow-sm ring-1 ring-gray-200">
        <h2 className="text-base font-semibold text-gray-900">Complete Maintenance</h2>
        <p className="mt-1 text-sm text-gray-500">
          Enter the maintenance log ID shown when the maintenance was scheduled to mark it resolved.
        </p>
        <form
          className="mt-3 flex flex-wrap items-end gap-3"
          onSubmit={completeForm.handleSubmit((values) =>
            completeMutation.mutate({ id: values.maintenanceLogId, resolutionNotes: values.resolutionNotes || undefined })
          )}
        >
          <div className="min-w-[260px]">
            <Input
              label="Maintenance log ID"
              error={completeForm.formState.errors.maintenanceLogId?.message}
              {...completeForm.register('maintenanceLogId')}
            />
          </div>
          <div className="min-w-[260px] flex-1">
            <Input
              label="Resolution notes (optional)"
              error={completeForm.formState.errors.resolutionNotes?.message}
              {...completeForm.register('resolutionNotes')}
            />
          </div>
          <Button type="submit" isLoading={completeMutation.isPending}>
            Mark Resolved
          </Button>
        </form>
      </div>}

      <BusFormModal
        isOpen={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingBus(null);
        }}
        bus={editingBus}
        onSubmit={handleFormSubmit}
        isSubmitting={createMutation.isPending || updateMutation.isPending}
      />

      <ScheduleMaintenanceModal
        isOpen={!!maintenanceBus}
        onClose={() => setMaintenanceBus(null)}
        bus={maintenanceBus}
        onSubmit={(payload) => maintenanceBus && maintenanceMutation.mutate({ busId: maintenanceBus._id, payload })}
        isSubmitting={maintenanceMutation.isPending}
      />
    </div>
  );
}
