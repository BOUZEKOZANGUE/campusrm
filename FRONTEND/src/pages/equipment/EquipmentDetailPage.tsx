import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  checkinEquipment,
  completeEquipmentMaintenance,
  getEquipmentDetail,
  getEquipmentMaintenanceHistory,
  logEquipmentMaintenance,
  requestEquipmentCheckout,
  type BookingConflictData,
  type MaintenanceLogEntry,
  type SuggestedSlot,
  type UserRef,
} from '@/api/equipment';
import {
  Badge,
  Button,
  Input,
  Select,
  Modal,
  Spinner,
  ErrorState,
  EmptyState,
  Table,
  type Column,
  type SelectOption,
} from '@/components/ui';
import { ApiError } from '@/types/api';
import {
  MAINTENANCE_PRIORITY_COLOR,
  MAINTENANCE_STATUS_COLOR,
  RESOURCE_STATUS_COLOR,
} from '@/utils/status';
import { formatDateTime, toDateInputValue, toIsoFromLocal, toTimeInputValue } from '@/utils/date';
import { toast } from '@/store/toast';
import { useAuthStore } from '@/store/auth';

const requestFormSchema = z.object({
  date: z.string().min(1, 'Date is required'),
  startTime: z.string().min(1, 'Start time is required'),
  endTime: z.string().min(1, 'End time is required'),
  purpose: z.string().trim().min(1, 'Purpose is required'),
});

type RequestFormValues = z.infer<typeof requestFormSchema>;

function defaultRequestValues(): RequestFormValues {
  const now = new Date();
  return {
    date: toDateInputValue(now),
    startTime: '',
    endTime: '',
    purpose: '',
  };
}

function personName(value: UserRef | string | null | undefined): string {
  if (!value) return '—';
  return typeof value === 'string' ? value : value.fullName;
}

/* ── Check in the active checkout ─────────────────────────────────────────── */

const checkinFormSchema = z.object({
  conditionAtReturn: z.string().trim().optional(),
  notes: z.string().trim().optional(),
});

type CheckinFormValues = z.infer<typeof checkinFormSchema>;

interface CheckinModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (values: CheckinFormValues) => void;
  isSubmitting: boolean;
}

function CheckinModal({ isOpen, onClose, onSubmit, isSubmitting }: CheckinModalProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CheckinFormValues>({ resolver: zodResolver(checkinFormSchema) });

  useEffect(() => {
    if (isOpen) reset({ conditionAtReturn: '', notes: '' });
  }, [isOpen, reset]);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Check In Equipment"
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="button" onClick={handleSubmit(onSubmit)} isLoading={isSubmitting}>
            Confirm check-in
          </Button>
        </>
      }
    >
      <form className="flex flex-col gap-4">
        <Input
          label="Condition at return"
          placeholder="e.g. Good, minor scratches, damaged"
          error={errors.conditionAtReturn?.message}
          {...register('conditionAtReturn')}
        />
        <Input label="Notes" placeholder="Flag damage or any other observations" error={errors.notes?.message} {...register('notes')} />
      </form>
    </Modal>
  );
}

/* ── Mark active maintenance resolved ─────────────────────────────────────── */

const resolveFormSchema = z.object({
  resolutionNotes: z.string().trim().optional(),
});

type ResolveFormValues = z.infer<typeof resolveFormSchema>;

interface ResolveModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (values: ResolveFormValues) => void;
  isSubmitting: boolean;
}

function ResolveModal({ isOpen, onClose, onSubmit, isSubmitting }: ResolveModalProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ResolveFormValues>({ resolver: zodResolver(resolveFormSchema) });

  useEffect(() => {
    if (isOpen) reset({ resolutionNotes: '' });
  }, [isOpen, reset]);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Mark Maintenance Resolved"
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="button" onClick={handleSubmit(onSubmit)} isLoading={isSubmitting}>
            Mark resolved
          </Button>
        </>
      }
    >
      <form className="flex flex-col gap-4">
        <Input
          label="Resolution notes"
          placeholder="What was done to resolve this issue?"
          error={errors.resolutionNotes?.message}
          {...register('resolutionNotes')}
        />
      </form>
    </Modal>
  );
}

/* ── Log a new maintenance issue ──────────────────────────────────────────── */

const PRIORITY_OPTIONS: SelectOption[] = [
  { value: 'LOW', label: 'Low' },
  { value: 'MEDIUM', label: 'Medium' },
  { value: 'HIGH', label: 'High' },
  { value: 'CRITICAL', label: 'Critical' },
];

const logMaintenanceFormSchema = z.object({
  description: z.string().trim().min(1, 'Description is required'),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']),
  scheduledDate: z.string().optional(),
});

type LogMaintenanceFormValues = z.infer<typeof logMaintenanceFormSchema>;

interface LogMaintenanceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (values: LogMaintenanceFormValues) => void;
  isSubmitting: boolean;
}

function LogMaintenanceModal({ isOpen, onClose, onSubmit, isSubmitting }: LogMaintenanceModalProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<LogMaintenanceFormValues>({
    resolver: zodResolver(logMaintenanceFormSchema),
    defaultValues: { description: '', priority: 'MEDIUM', scheduledDate: '' },
  });

  useEffect(() => {
    if (isOpen) reset({ description: '', priority: 'MEDIUM', scheduledDate: '' });
  }, [isOpen, reset]);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Log Maintenance Issue"
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="button" onClick={handleSubmit(onSubmit)} isLoading={isSubmitting}>
            Log issue
          </Button>
        </>
      }
    >
      <form className="flex flex-col gap-4">
        <Input label="Description" placeholder="What's wrong with this item?" error={errors.description?.message} {...register('description')} />
        <Select label="Priority" options={PRIORITY_OPTIONS} error={errors.priority?.message} {...register('priority')} />
        <Input type="date" label="Scheduled date (optional)" error={errors.scheduledDate?.message} {...register('scheduledDate')} />
      </form>
    </Modal>
  );
}

/* ── Page ──────────────────────────────────────────────────────────────────── */

export function EquipmentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const hasRole = useAuthStore((state) => state.hasRole);

  const [conflict, setConflict] = useState<BookingConflictData | null>(null);
  const [checkinOpen, setCheckinOpen] = useState(false);
  const [resolveOpen, setResolveOpen] = useState(false);
  const [logMaintenanceOpen, setLogMaintenanceOpen] = useState(false);

  const isManager = hasRole('EQUIPMENT_MANAGER', 'ADMIN');

  const detailQuery = useQuery({
    queryKey: ['equipment', 'detail', id],
    queryFn: () => getEquipmentDetail(id!),
    enabled: !!id,
  });

  const maintenanceQuery = useQuery({
    queryKey: ['equipment', 'maintenance', id],
    queryFn: () => getEquipmentMaintenanceHistory(id!),
    enabled: !!id && isManager,
  });

  const invalidateAll = () => {
    void queryClient.invalidateQueries({ queryKey: ['equipment', 'detail', id] });
    void queryClient.invalidateQueries({ queryKey: ['equipment'] });
    void queryClient.invalidateQueries({ queryKey: ['equipment', 'maintenance', id] });
    void queryClient.invalidateQueries({ queryKey: ['equipment', 'bookings', 'me'] });
    void queryClient.invalidateQueries({ queryKey: ['equipment', 'overdue'] });
  };

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<RequestFormValues>({ resolver: zodResolver(requestFormSchema), defaultValues: defaultRequestValues() });

  const requestMutation = useMutation({
    mutationFn: (values: RequestFormValues) =>
      requestEquipmentCheckout(id!, {
        startTime: toIsoFromLocal(values.date, values.startTime),
        endTime: toIsoFromLocal(values.date, values.endTime),
        purpose: values.purpose,
      }),
    onSuccess: () => {
      toast.success('Checkout request submitted and pending approval.');
      setConflict(null);
      reset(defaultRequestValues());
      invalidateAll();
    },
    onError: (err) => {
      if (err instanceof ApiError && err.status === 409 && err.data) {
        setConflict(err.data as BookingConflictData);
        toast.error(err.message);
        return;
      }
      setConflict(null);
      toast.error(err instanceof ApiError ? err.message : 'Unable to submit this request.');
    },
  });

  const checkinMutation = useMutation({
    mutationFn: (values: CheckinFormValues) =>
      checkinEquipment(detail!.activeCheckout!._id, {
        conditionAtReturn: values.conditionAtReturn || undefined,
        notes: values.notes || undefined,
      }),
    onSuccess: () => {
      toast.success('Equipment checked in.');
      setCheckinOpen(false);
      invalidateAll();
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Unable to record this check-in.'),
  });

  const resolveMutation = useMutation({
    mutationFn: (values: ResolveFormValues) =>
      completeEquipmentMaintenance(detail!.activeMaintenance!._id, values.resolutionNotes || undefined),
    onSuccess: () => {
      toast.success('Maintenance marked resolved.');
      setResolveOpen(false);
      invalidateAll();
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Unable to update this maintenance entry.'),
  });

  const logMaintenanceMutation = useMutation({
    mutationFn: (values: LogMaintenanceFormValues) =>
      logEquipmentMaintenance(id!, {
        description: values.description,
        priority: values.priority,
        scheduledDate: values.scheduledDate || undefined,
      }),
    onSuccess: () => {
      toast.success('Maintenance issue logged.');
      setLogMaintenanceOpen(false);
      invalidateAll();
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Unable to log this maintenance issue.'),
  });

  function handleAlternativeClick(slot: SuggestedSlot) {
    const start = new Date(slot.startTime);
    const end = new Date(slot.endTime);
    setValue('date', toDateInputValue(start));
    setValue('startTime', toTimeInputValue(start));
    setValue('endTime', toTimeInputValue(end));
    setConflict(null);
  }

  useEffect(() => {
    setConflict(null);
  }, [id]);

  const detail = detailQuery.data?.data;
  const history = maintenanceQuery.data?.data;

  const maintenanceColumns: Column<MaintenanceLogEntry>[] = [
    { header: 'Reported', accessor: (m) => formatDateTime(m.reportDate) },
    { header: 'Description', accessor: (m) => m.description },
    {
      header: 'Priority',
      accessor: (m) => <Badge color={MAINTENANCE_PRIORITY_COLOR[m.priority ?? 'MEDIUM'] ?? 'gray'}>{m.priority ?? 'MEDIUM'}</Badge>,
    },
    {
      header: 'Status',
      accessor: (m) => <Badge color={MAINTENANCE_STATUS_COLOR[m.status] ?? 'gray'}>{m.status}</Badge>,
    },
    { header: 'Reported by', accessor: (m) => personName(m.reportedBy) },
    { header: 'Assigned to', accessor: (m) => personName(m.assignedTo) },
    { header: 'Scheduled', accessor: (m) => formatDateTime(m.scheduledDate) },
    { header: 'Resolved', accessor: (m) => formatDateTime(m.resolvedDate) },
  ];

  if (detailQuery.isLoading) {
    return (
      <div className="flex justify-center py-12">
        <Spinner />
      </div>
    );
  }

  if (detailQuery.isError || !detail) {
    return (
      <ErrorState
        message={detailQuery.error instanceof ApiError ? detailQuery.error.message : 'Unable to load this item.'}
        onRetry={() => void detailQuery.refetch()}
      />
    );
  }

  const isRetired = detail.status === 'RETIRED';

  return (
    <div className="flex flex-col gap-6">
      <button
        type="button"
        onClick={() => navigate('/equipment')}
        className="self-start text-sm font-medium text-primary-600 hover:text-primary-700"
      >
        &larr; Back to equipment
      </button>

      <div className="rounded-lg bg-white p-6 shadow-sm ring-1 ring-gray-200">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-xl font-semibold text-gray-900">{detail.name}</h1>
            {detail.location && <p className="mt-1 text-sm text-gray-500">{detail.location}</p>}
          </div>
          <Badge color={RESOURCE_STATUS_COLOR[detail.liveStatus] ?? 'gray'}>{detail.liveStatus}</Badge>
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {detail.capacity != null && (
            <div>
              <p className="text-sm text-gray-500">Capacity</p>
              <p className="text-sm font-medium text-gray-900">{detail.capacity}</p>
            </div>
          )}
          {detail.description && (
            <div>
              <p className="text-sm text-gray-500">Description</p>
              <p className="text-sm font-medium text-gray-900">{detail.description}</p>
            </div>
          )}
          {detail.tags && detail.tags.length > 0 && (
            <div>
              <p className="text-sm text-gray-500">Tags</p>
              <div className="mt-1 flex flex-wrap gap-1">
                {detail.tags.map((tag) => (
                  <Badge key={tag}>{tag}</Badge>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {detail.activeCheckout && (
        <div className="rounded-lg bg-white p-6 shadow-sm ring-1 ring-gray-200">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold text-gray-900">Currently Checked Out</h2>
              <p className="text-sm text-gray-500">
                Borrowed by {detail.activeCheckout.createdBy?.fullName ?? 'Unknown user'}
              </p>
            </div>
            <Badge color={detail.activeCheckout.status === 'OVERDUE' ? 'red' : 'blue'}>{detail.activeCheckout.status}</Badge>
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <div>
              <p className="text-sm text-gray-500">Checked out</p>
              <p className="text-sm font-medium text-gray-900">{formatDateTime(detail.activeCheckout.checkoutTime)}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Due</p>
              <p className="text-sm font-medium text-gray-900">{formatDateTime(detail.activeCheckout.dueTime)}</p>
            </div>
            {detail.activeCheckout.condition?.atCheckout && (
              <div>
                <p className="text-sm text-gray-500">Condition at checkout</p>
                <p className="text-sm font-medium text-gray-900">{detail.activeCheckout.condition.atCheckout}</p>
              </div>
            )}
          </div>
          {isManager && (
            <div className="mt-4">
              <Button onClick={() => setCheckinOpen(true)}>Check in this item</Button>
            </div>
          )}
        </div>
      )}

      {detail.activeMaintenance && (
        <div className="rounded-lg bg-white p-6 shadow-sm ring-1 ring-gray-200">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold text-gray-900">Maintenance</h2>
              <p className="text-sm text-gray-500">{detail.activeMaintenance.description}</p>
            </div>
            <div className="flex gap-2">
              <Badge color={MAINTENANCE_PRIORITY_COLOR[detail.activeMaintenance.priority ?? 'MEDIUM'] ?? 'gray'}>
                {detail.activeMaintenance.priority ?? 'MEDIUM'}
              </Badge>
              <Badge color={MAINTENANCE_STATUS_COLOR[detail.activeMaintenance.status] ?? 'gray'}>
                {detail.activeMaintenance.status}
              </Badge>
            </div>
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <p className="text-sm text-gray-500">Reported</p>
              <p className="text-sm font-medium text-gray-900">{formatDateTime(detail.activeMaintenance.reportDate)}</p>
            </div>
            {detail.activeMaintenance.scheduledDate && (
              <div>
                <p className="text-sm text-gray-500">Scheduled</p>
                <p className="text-sm font-medium text-gray-900">{formatDateTime(detail.activeMaintenance.scheduledDate)}</p>
              </div>
            )}
          </div>
          {isManager && (
            <div className="mt-4">
              <Button onClick={() => setResolveOpen(true)}>Mark resolved</Button>
            </div>
          )}
        </div>
      )}

      {hasRole('STUDENT', 'FACULTY', 'STAFF') && (
        <div className="rounded-lg bg-white p-6 shadow-sm ring-1 ring-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">Request this item</h2>
          <p className="text-sm text-gray-500">Submit a request — it will be reviewed by the resource manager.</p>

          {isRetired ? (
            <div className="mt-4">
              <EmptyState title="This item is retired" description="Retired equipment cannot be requested." />
            </div>
          ) : (
            <>
              {conflict && (
                <div className="mt-4 rounded-md border border-yellow-200 bg-yellow-50 p-4">
                  <p className="text-sm font-medium text-yellow-800">
                    This time slot conflicts with an existing booking or scheduled maintenance for this item.
                  </p>
                  {conflict.suggestedAlternatives.length > 0 ? (
                    <>
                      <p className="mt-2 text-sm text-yellow-700">Try one of these available slots instead:</p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {conflict.suggestedAlternatives.map((slot, i) => (
                          <button
                            key={i}
                            type="button"
                            onClick={() => handleAlternativeClick(slot)}
                            className="rounded-md bg-white px-3 py-1.5 text-sm font-medium text-yellow-800 ring-1 ring-inset ring-yellow-300 hover:bg-yellow-100"
                          >
                            {formatDateTime(slot.startTime)} – {formatDateTime(slot.endTime)}
                          </button>
                        ))}
                      </div>
                    </>
                  ) : (
                    <p className="mt-2 text-sm text-yellow-700">No alternative slots were found nearby — try a different date.</p>
                  )}
                </div>
              )}

              <form onSubmit={handleSubmit((values) => requestMutation.mutate(values))} className="mt-4 flex flex-col gap-4">
                <div className="grid gap-4 sm:grid-cols-3">
                  <Input type="date" label="Date" error={errors.date?.message} {...register('date')} />
                  <Input type="time" label="Start time" error={errors.startTime?.message} {...register('startTime')} />
                  <Input type="time" label="End time" error={errors.endTime?.message} {...register('endTime')} />
                </div>
                <Input label="Purpose" placeholder="e.g. Final-year project demo" error={errors.purpose?.message} {...register('purpose')} />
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

      {isManager && (
        <div className="rounded-lg bg-white p-6 shadow-sm ring-1 ring-gray-200">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-gray-900">Maintenance History</h2>
              <p className="text-sm text-gray-500">Past and open maintenance entries for this item.</p>
            </div>
            <Button onClick={() => setLogMaintenanceOpen(true)}>Log Maintenance</Button>
          </div>

          <div className="mt-4">
            {maintenanceQuery.isLoading ? (
              <div className="flex justify-center py-12">
                <Spinner />
              </div>
            ) : maintenanceQuery.isError ? (
              <ErrorState
                message={maintenanceQuery.error instanceof ApiError ? maintenanceQuery.error.message : 'Unable to load maintenance history.'}
                onRetry={() => void maintenanceQuery.refetch()}
              />
            ) : !history || history.length === 0 ? (
              <EmptyState title="No maintenance history" description="Maintenance issues logged for this item will appear here." />
            ) : (
              <Table columns={maintenanceColumns} data={history} rowKey={(m) => m._id} />
            )}
          </div>
        </div>
      )}

      <CheckinModal
        isOpen={checkinOpen}
        onClose={() => setCheckinOpen(false)}
        onSubmit={(values) => checkinMutation.mutate(values)}
        isSubmitting={checkinMutation.isPending}
      />
      <ResolveModal
        isOpen={resolveOpen}
        onClose={() => setResolveOpen(false)}
        onSubmit={(values) => resolveMutation.mutate(values)}
        isSubmitting={resolveMutation.isPending}
      />
      <LogMaintenanceModal
        isOpen={logMaintenanceOpen}
        onClose={() => setLogMaintenanceOpen(false)}
        onSubmit={(values) => logMaintenanceMutation.mutate(values)}
        isSubmitting={logMaintenanceMutation.isPending}
      />
    </div>
  );
}
