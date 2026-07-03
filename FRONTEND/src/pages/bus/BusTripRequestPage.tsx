import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { getRoutes } from '@/api/bus';
import { submitBusTripRequest, getMyBusTripRequests, type BusTripRequest } from '@/api/busRequests';
import {
  Badge,
  Button,
  Input,
  Select,
  Spinner,
  ErrorState,
  EmptyState,
  Table,
  type Column,
  type SelectOption,
} from '@/components/ui';
import { ApiError } from '@/types/api';
import { formatDate } from '@/utils/date';
import { toast } from '@/store/toast';

const BUS_REQUEST_STATUS_COLOR: Record<string, 'yellow' | 'green' | 'red' | 'gray'> = {
  PENDING: 'yellow',
  APPROVED: 'green',
  REJECTED: 'red',
};

const requestFormSchema = z.object({
  routeId: z.string().optional(),
  origin: z.string().trim().optional(),
  destination: z.string().trim().min(1, 'Destination is required'),
  preferredDate: z.string().min(1, 'Date is required'),
  preferredDepartureTime: z.string().min(1, 'Departure time is required'),
  numberOfPassengers: z.coerce.number().int().min(1, 'At least 1 passenger is required'),
  purpose: z.string().trim().min(1, 'Purpose is required'),
  notes: z.string().trim().optional(),
});

type RequestFormInput = z.input<typeof requestFormSchema>;
type RequestFormOutput = z.output<typeof requestFormSchema>;

function defaultValues(): RequestFormInput {
  return {
    routeId: '',
    origin: 'Main Campus',
    destination: '',
    preferredDate: '',
    preferredDepartureTime: '',
    numberOfPassengers: 1,
    purpose: '',
    notes: '',
  };
}

export function BusTripRequestPage() {
  const queryClient = useQueryClient();

  const routesQuery = useQuery({ queryKey: ['bus', 'routes'], queryFn: getRoutes });
  const myRequestsQuery = useQuery({ queryKey: ['bus-requests', 'me'], queryFn: getMyBusTripRequests });

  const routeOptions: SelectOption[] = (routesQuery.data?.data ?? []).map((r) => ({
    value: r._id,
    label: `${r.name} (${r.origin} → ${r.destination})`,
  }));

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<RequestFormInput, unknown, RequestFormOutput>({
    resolver: zodResolver(requestFormSchema),
    defaultValues: defaultValues(),
  });

  const submitMutation = useMutation({
    mutationFn: (values: RequestFormOutput) =>
      submitBusTripRequest({
        route: values.routeId || undefined,
        origin: values.origin || undefined,
        destination: values.destination,
        preferredDate: values.preferredDate,
        preferredDepartureTime: values.preferredDepartureTime,
        numberOfPassengers: values.numberOfPassengers,
        purpose: values.purpose,
        notes: values.notes || undefined,
      }),
    onSuccess: () => {
      toast.success('Bus trip request submitted — the bus manager will review it.');
      reset(defaultValues());
      void queryClient.invalidateQueries({ queryKey: ['bus-requests', 'me'] });
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Unable to submit this request.'),
  });

  const columns: Column<BusTripRequest>[] = [
    { header: 'Route / Destination', accessor: (r) => (r.route ? `${r.route.origin} → ${r.route.destination}` : `${r.origin} → ${r.destination}`) },
    { header: 'Date', accessor: (r) => formatDate(r.preferredDate) },
    { header: 'Departure', accessor: (r) => r.preferredDepartureTime },
    { header: 'Passengers', accessor: (r) => r.numberOfPassengers },
    { header: 'Purpose', accessor: (r) => r.purpose },
    {
      header: 'Status',
      accessor: (r) => (
        <div>
          <Badge color={BUS_REQUEST_STATUS_COLOR[r.status] ?? 'gray'}>{r.status}</Badge>
          {r.status === 'REJECTED' && r.rejectionReason && (
            <p className="mt-1 text-xs text-gray-500">{r.rejectionReason}</p>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold text-gray-900">Bus Trip Request</h1>
        <p className="text-sm text-gray-500">Request a bus trip for a class outing, field visit, or official errand. The bus manager reviews every request.</p>
      </div>

      <div className="rounded-lg bg-white p-6 shadow-sm ring-1 ring-gray-200">
        <h2 className="text-lg font-semibold text-gray-900">New Request</h2>
        <form onSubmit={handleSubmit((values) => submitMutation.mutate(values))} className="mt-4 flex flex-col gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Select
              label="Route (optional)"
              placeholder="No specific route — custom destination"
              options={routeOptions}
              error={errors.routeId?.message}
              {...register('routeId')}
            />
            <Input label="Origin" error={errors.origin?.message} {...register('origin')} />
          </div>
          <Input label="Destination" placeholder="e.g. City Museum" error={errors.destination?.message} {...register('destination')} />
          <div className="grid gap-4 sm:grid-cols-3">
            <Input type="date" label="Preferred date" error={errors.preferredDate?.message} {...register('preferredDate')} />
            <Input type="time" label="Preferred departure time" error={errors.preferredDepartureTime?.message} {...register('preferredDepartureTime')} />
            <Input type="number" min={1} label="Number of passengers" error={errors.numberOfPassengers?.message} {...register('numberOfPassengers')} />
          </div>
          <Input label="Purpose" placeholder="Why is this trip needed?" error={errors.purpose?.message} {...register('purpose')} />
          <Input label="Additional notes (optional)" error={errors.notes?.message} {...register('notes')} />
          <div>
            <Button type="submit" isLoading={submitMutation.isPending}>
              Submit request
            </Button>
          </div>
        </form>
      </div>

      <div className="rounded-lg bg-white p-6 shadow-sm ring-1 ring-gray-200">
        <h2 className="text-lg font-semibold text-gray-900">My Requests</h2>
        <div className="mt-4">
          {myRequestsQuery.isLoading ? (
            <div className="flex justify-center py-12">
              <Spinner />
            </div>
          ) : myRequestsQuery.isError ? (
            <ErrorState
              message={myRequestsQuery.error instanceof ApiError ? myRequestsQuery.error.message : 'Unable to load your requests.'}
              onRetry={() => void myRequestsQuery.refetch()}
            />
          ) : !myRequestsQuery.data?.data || myRequestsQuery.data.data.length === 0 ? (
            <EmptyState title="No requests yet" description="Bus trip requests you submit will appear here." />
          ) : (
            <Table columns={columns} data={myRequestsQuery.data.data} rowKey={(r) => r._id} />
          )}
        </div>
      </div>
    </div>
  );
}
