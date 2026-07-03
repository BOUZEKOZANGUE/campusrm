import { useState, type FormEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getAttendanceReport, getSubjects, type AttendanceReportRow } from '@/api/logbook';
import { fetchCsv, fetchPdf } from '@/utils/csv';
import { Badge, Button, EmptyState, ErrorState, Select, Spinner, StatCard, Table, type Column, type SelectOption } from '@/components/ui';
import { ApiError } from '@/types/api';
import { useAuthStore } from '@/store/auth';
import { toast } from '@/store/toast';

export function AttendanceReportPage() {
  const role = useAuthStore((state) => state.user?.role);
  const [subjectId, setSubjectId] = useState('');
  const [generated, setGenerated] = useState(false);
  const [isExportingCsv, setIsExportingCsv] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);

  const subjectsQuery = useQuery({ queryKey: ['logbook', 'subjects'], queryFn: getSubjects });
  const subjects = subjectsQuery.data?.data ?? [];

  const reportQuery = useQuery({
    queryKey: ['logbook', 'attendance', 'report', subjectId],
    queryFn: () => getAttendanceReport(subjectId || undefined),
    enabled: generated,
  });

  const subjectOptions: SelectOption[] = subjects.map((s) => ({ value: s._id, label: s.code ? `${s.name} (${s.code})` : s.name }));

  function handleGenerate(e: FormEvent) {
    e.preventDefault();
    if (role === 'FACULTY' && !subjectId) {
      toast.error('Select a subject.');
      return;
    }
    setGenerated(true);
    void reportQuery.refetch();
  }

  async function handleExportCsv() {
    if (role === 'FACULTY' && !subjectId) {
      toast.error('Select a subject.');
      return;
    }
    setIsExportingCsv(true);
    try {
      await fetchCsv('/logbook/attendance/report', { subjectId: subjectId || undefined });
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Unable to export the report.');
    } finally {
      setIsExportingCsv(false);
    }
  }

  async function handleExportPdf() {
    if (role === 'FACULTY' && !subjectId) {
      toast.error('Select a subject.');
      return;
    }
    setIsExportingPdf(true);
    try {
      await fetchPdf('/logbook/attendance/report', { subjectId: subjectId || undefined });
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Unable to export the report.');
    } finally {
      setIsExportingPdf(false);
    }
  }

  const report = reportQuery.data?.data;
  const belowMinimumCount = report?.rows.filter((r) => r.belowMinimum).length ?? 0;

  const columns: Column<AttendanceReportRow>[] = [
    { header: 'Subject', accessor: (r) => r.subjectName },
    { header: 'Student', accessor: (r) => r.fullName },
    { header: 'Present', accessor: (r) => r.present },
    { header: 'Late', accessor: (r) => r.late },
    { header: 'Absent', accessor: (r) => r.absent },
    { header: 'Total', accessor: (r) => r.total },
    {
      header: 'Attendance %',
      accessor: (r) => <Badge color={r.belowMinimum ? 'red' : 'green'}>{r.percent}%</Badge>,
    },
    {
      header: 'Status',
      accessor: (r) => (r.belowMinimum ? <Badge color="red">Below minimum</Badge> : <Badge color="green">OK</Badge>),
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold text-gray-900">Attendance Report</h1>
        <p className="text-sm text-gray-500">
          {role === 'FACULTY'
            ? 'Generate an attendance report for one of your subjects, or export it as CSV.'
            : 'Generate an attendance report across subjects, or export it as CSV.'}
        </p>
      </div>

      <form
        onSubmit={handleGenerate}
        className="flex flex-wrap items-end gap-3 rounded-lg bg-white p-4 shadow-sm ring-1 ring-gray-200"
      >
        <div className="min-w-[240px]">
          <Select
            label="Subject"
            placeholder={role === 'FACULTY' ? 'Select a subject' : 'All subjects'}
            options={subjectOptions}
            value={subjectId}
            onChange={(e) => setSubjectId(e.target.value)}
          />
        </div>
        <Button type="submit" isLoading={reportQuery.isFetching}>
          Generate Report
        </Button>
        <Button type="button" variant="secondary" onClick={() => void handleExportCsv()} isLoading={isExportingCsv}>
          Export CSV
        </Button>
        <Button type="button" variant="secondary" onClick={() => void handleExportPdf()} isLoading={isExportingPdf}>
          Export PDF
        </Button>
      </form>

      {!generated ? (
        <EmptyState title="No report generated yet" description="Choose a subject (if required) and click Generate Report." />
      ) : reportQuery.isLoading ? (
        <div className="flex justify-center py-12">
          <Spinner />
        </div>
      ) : reportQuery.isError ? (
        <ErrorState
          message={reportQuery.error instanceof ApiError ? reportQuery.error.message : 'Unable to load the report.'}
          onRetry={() => void reportQuery.refetch()}
        />
      ) : report ? (
        report.rows.length === 0 ? (
          <EmptyState title="No attendance data" description="No attendance has been recorded yet." />
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <StatCard label="Minimum Attendance %" value={`${report.minAttendancePercent}%`} icon="chart" accent="primary" />
              <StatCard label="Students Reported" value={report.rows.length} icon="users" accent="gray" />
              <StatCard label="Below Minimum" value={belowMinimumCount} icon="exclamation" accent="red" />
            </div>
            <Table columns={columns} data={report.rows} rowKey={(r) => `${r.subjectId}-${r.studentId}`} />
          </>
        )
      ) : null}
    </div>
  );
}
