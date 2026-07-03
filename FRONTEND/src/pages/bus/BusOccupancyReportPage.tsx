import { useState, type FormEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getOccupancyReport, type OccupancyRow } from '@/api/bus';
import { fetchCsv, fetchPdf } from '@/utils/csv';
import { Badge, Button, Input, Spinner, ErrorState, EmptyState, Table, type Column } from '@/components/ui';
import { ApiError } from '@/types/api';
import { RESOURCE_STATUS_COLOR } from '@/utils/status';
import { toast } from '@/store/toast';

function isoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

const TODAY = new Date();
const THIRTY_DAYS_AGO = new Date(TODAY.getTime() - 30 * 24 * 60 * 60 * 1000);

export function BusOccupancyReportPage() {
  const [from, setFrom] = useState(isoDate(THIRTY_DAYS_AGO));
  const [to, setTo] = useState(isoDate(TODAY));
  const [range, setRange] = useState<{ from: string; to: string } | null>(null);
  const [isExportingCsv, setIsExportingCsv] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);

  const query = useQuery({
    queryKey: ['bus', 'reports', 'occupancy', range],
    queryFn: () => getOccupancyReport(range!.from, range!.to),
    enabled: !!range,
  });

  function handleGenerate(e: FormEvent) {
    e.preventDefault();
    if (!from || !to) {
      toast.error('Select both a start and end date.');
      return;
    }
    setRange({ from, to });
  }

  async function handleExportCsv() {
    if (!from || !to) {
      toast.error('Select both a start and end date.');
      return;
    }
    setIsExportingCsv(true);
    try {
      await fetchCsv('/bus/reports/occupancy', { from, to });
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Unable to export the report.');
    } finally {
      setIsExportingCsv(false);
    }
  }

  async function handleExportPdf() {
    if (!from || !to) {
      toast.error('Select both a start and end date.');
      return;
    }
    setIsExportingPdf(true);
    try {
      await fetchPdf('/bus/reports/occupancy', { from, to });
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Unable to export the report.');
    } finally {
      setIsExportingPdf(false);
    }
  }

  const report = query.data?.data;

  const columns: Column<OccupancyRow>[] = [
    { header: 'Bus', accessor: (b) => b.name },
    { header: 'Capacity', accessor: (b) => b.capacity ?? '—' },
    {
      header: 'Status',
      accessor: (b) => <Badge color={RESOURCE_STATUS_COLOR[b.status] ?? 'gray'}>{b.status}</Badge>,
    },
    { header: 'Trips', accessor: (b) => b.trips },
    { header: 'Seats Booked', accessor: (b) => b.seatsBooked },
    { header: 'Occupancy %', accessor: (b) => `${b.occupancyPercent}%` },
    { header: 'Km Travelled', accessor: (b) => b.kmTravelled },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold text-gray-900">Bus Occupancy Report</h1>
        <p className="text-sm text-gray-500">Review per-bus occupancy and distance travelled for a date range, or export it as CSV.</p>
      </div>

      <form
        onSubmit={handleGenerate}
        className="flex flex-wrap items-end gap-3 rounded-lg bg-white p-4 shadow-sm ring-1 ring-gray-200"
      >
        <div className="min-w-[170px]">
          <Input type="date" label="From" value={from} onChange={(e) => setFrom(e.target.value)} max={to} />
        </div>
        <div className="min-w-[170px]">
          <Input type="date" label="To" value={to} onChange={(e) => setTo(e.target.value)} min={from} />
        </div>
        <Button type="submit" isLoading={query.isFetching}>
          Generate Report
        </Button>
        <Button type="button" variant="secondary" onClick={() => void handleExportCsv()} isLoading={isExportingCsv}>
          Export CSV
        </Button>
        <Button type="button" variant="secondary" onClick={() => void handleExportPdf()} isLoading={isExportingPdf}>
          Export PDF
        </Button>
      </form>

      {!range ? (
        <EmptyState
          title="No report generated yet"
          description="Choose a date range and click Generate Report to preview bus occupancy."
        />
      ) : query.isLoading ? (
        <div className="flex justify-center py-12">
          <Spinner />
        </div>
      ) : query.isError ? (
        <ErrorState
          message={query.error instanceof ApiError ? query.error.message : 'Unable to load the report.'}
          onRetry={() => void query.refetch()}
        />
      ) : report ? (
        report.buses.length === 0 ? (
          <EmptyState title="No buses configured" description="There are no buses to report on." />
        ) : (
          <Table columns={columns} data={report.buses} rowKey={(b) => b.busId} />
        )
      ) : null}
    </div>
  );
}
