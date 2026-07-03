import { useState, type FormEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getCirculationReport, type CirculationTransaction } from '@/api/library';
import { fetchCsv, fetchPdf } from '@/utils/csv';
import { Badge, Button, Input, Spinner, ErrorState, EmptyState, StatCard, Table, type Column } from '@/components/ui';
import { ApiError } from '@/types/api';
import { formatDateTime } from '@/utils/date';
import { LIBRARY_TRANSACTION_STATUS_COLOR } from '@/utils/status';
import { toast } from '@/store/toast';

function isoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

const TODAY = new Date();
const THIRTY_DAYS_AGO = new Date(TODAY.getTime() - 30 * 24 * 60 * 60 * 1000);

export function CirculationReportPage() {
  const [from, setFrom] = useState(isoDate(THIRTY_DAYS_AGO));
  const [to, setTo] = useState(isoDate(TODAY));
  const [range, setRange] = useState<{ from: string; to: string } | null>(null);
  const [isExportingCsv, setIsExportingCsv] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);

  const query = useQuery({
    queryKey: ['library', 'reports', 'circulation', range],
    queryFn: () => getCirculationReport(range!.from, range!.to),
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
      await fetchCsv('/library/reports/circulation', { from, to });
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
      await fetchPdf('/library/reports/circulation', { from, to });
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Unable to export the report.');
    } finally {
      setIsExportingPdf(false);
    }
  }

  const report = query.data?.data;

  const columns: Column<CirculationTransaction>[] = [
    { header: 'Book', accessor: (t) => t.book?.name ?? 'Unknown title' },
    { header: 'Borrower', accessor: (t) => t.user?.fullName ?? 'Unknown' },
    { header: 'Checked out', accessor: (t) => formatDateTime(t.checkoutDate) },
    { header: 'Due', accessor: (t) => formatDateTime(t.dueDate) },
    { header: 'Returned', accessor: (t) => formatDateTime(t.returnDate) },
    {
      header: 'Status',
      accessor: (t) => <Badge color={LIBRARY_TRANSACTION_STATUS_COLOR[t.status] ?? 'gray'}>{t.status}</Badge>,
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold text-gray-900">Circulation Report</h1>
        <p className="text-sm text-gray-500">Review borrowing activity for a date range, or export it as CSV.</p>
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
          description="Choose a date range and click Generate Report to preview circulation activity."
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
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="Total Borrows" value={report.summary.totalBorrows} icon="book" accent="primary" />
            <StatCard label="Returned" value={report.summary.returns} icon="check-circle" accent="green" />
            <StatCard label="Active" value={report.summary.active} icon="clipboard" accent="gray" />
            <StatCard label="Overdue" value={report.summary.overdue} icon="exclamation" accent="red" />
          </div>

          {report.transactions.length === 0 ? (
            <EmptyState title="No activity in this range" description="Try a different date range." />
          ) : (
            <Table columns={columns} data={report.transactions} rowKey={(t) => t._id} />
          )}
        </>
      ) : null}
    </div>
  );
}
