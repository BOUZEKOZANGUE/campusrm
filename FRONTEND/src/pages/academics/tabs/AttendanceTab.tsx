import { useMemo, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  editAttendance,
  getClassLogs,
  getEnrolledStudents,
  recordAttendance,
  type AttendanceResult,
  type AttendanceRow,
  type AttendanceStatus,
} from '@/api/logbook';
import { Badge, Button, EmptyState, ErrorState, Select, Spinner, Table, type Column, type SelectOption } from '@/components/ui';
import { ApiError } from '@/types/api';
import { formatDate } from '@/utils/date';
import { toast } from '@/store/toast';
import { cn } from '@/utils/cn';

const STATUSES: AttendanceStatus[] = ['PRESENT', 'LATE', 'ABSENT'];

const STATUS_STYLES: Record<AttendanceStatus, string> = {
  PRESENT: 'bg-green-600 text-white',
  LATE: 'bg-yellow-500 text-white',
  ABSENT: 'bg-red-600 text-white',
};

interface AttendanceTabProps {
  subjectId: string;
}

export function AttendanceTab({ subjectId }: AttendanceTabProps) {
  const queryClient = useQueryClient();
  const [logId, setLogId] = useState('');
  const [mode, setMode] = useState<'create' | 'edit'>('create');
  const [attendance, setAttendance] = useState<Record<string, AttendanceStatus>>({});
  const [result, setResult] = useState<AttendanceResult | null>(null);

  const logsQuery = useQuery({ queryKey: ['logbook', 'class-logs', subjectId], queryFn: () => getClassLogs(subjectId) });
  const studentsQuery = useQuery({
    queryKey: ['logbook', 'students', subjectId],
    queryFn: () => getEnrolledStudents(subjectId),
  });

  const logs = logsQuery.data?.data;
  const students = studentsQuery.data?.data ?? [];

  const logOptions: SelectOption[] = useMemo(
    () => (logs ?? []).map((l) => ({ value: l._id, label: `${formatDate(l.date)} · Period ${l.period} · ${l.topic}` })),
    [logs]
  );

  const submitMutation = useMutation({
    mutationFn: (rows: AttendanceRow[]) => (mode === 'edit' ? editAttendance(logId, rows) : recordAttendance(logId, rows)),
    onSuccess: (res) => {
      toast.success(mode === 'edit' ? 'Attendance updated.' : 'Attendance recorded.');
      setResult(res.data);
      setMode('edit');
      void queryClient.invalidateQueries({ queryKey: ['logbook', 'progress', subjectId] });
    },
    onError: (err) => {
      if (err instanceof ApiError && err.status === 409) {
        toast.info('Attendance already recorded for this session — switching to edit mode. Click Save again to update.');
        setMode('edit');
        return;
      }
      toast.error(err instanceof ApiError ? err.message : 'Unable to save attendance.');
    },
  });

  function handleLogChange(id: string) {
    setLogId(id);
    setMode('create');
    setResult(null);
  }

  function setStatus(studentId: string, status: AttendanceStatus) {
    setAttendance((prev) => ({ ...prev, [studentId]: status }));
  }

  function handleSubmit() {
    if (!logId) {
      toast.error('Select a class session first.');
      return;
    }
    const rows: AttendanceRow[] = students.map((s) => ({ studentId: s._id, status: attendance[s._id] ?? 'PRESENT' }));
    submitMutation.mutate(rows);
  }

  const resultColumns: Column<AttendanceResult['students'][number]>[] = [
    {
      header: 'Student',
      accessor: (r) => students.find((s) => s._id === r.studentId)?.fullName ?? r.studentId,
    },
    { header: 'Present', accessor: (r) => r.present },
    { header: 'Late', accessor: (r) => r.late },
    { header: 'Absent', accessor: (r) => r.absent },
    { header: 'Total', accessor: (r) => r.total },
    { header: 'Attendance %', accessor: (r) => <Badge color={r.percent < 75 ? 'red' : 'green'}>{r.percent}%</Badge> },
  ];

  if (logsQuery.isLoading || studentsQuery.isLoading) {
    return (
      <div className="flex justify-center py-12">
        <Spinner />
      </div>
    );
  }

  if (logsQuery.isError || studentsQuery.isError) {
    return (
      <ErrorState
        message="Unable to load attendance data."
        onRetry={() => {
          void logsQuery.refetch();
          void studentsQuery.refetch();
        }}
      />
    );
  }

  if (!logs || logs.length === 0) {
    return <EmptyState title="No class sessions yet" description="Add a class log first, then come back to record attendance." />;
  }

  if (students.length === 0) {
    return <EmptyState title="No students enrolled" description="Enroll students before recording attendance." />;
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3 rounded-lg bg-white p-4 shadow-sm ring-1 ring-gray-200">
        <div className="min-w-[280px] flex-1">
          <Select
            label="Class session"
            placeholder="Select a date / period"
            options={logOptions}
            value={logId}
            onChange={(e) => handleLogChange(e.target.value)}
          />
        </div>
        {mode === 'edit' && <Badge color="yellow">Edit mode — attendance already recorded for this session</Badge>}
      </div>

      {logId && (
        <>
          <div className="overflow-x-auto rounded-lg ring-1 ring-gray-200">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Student</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 bg-white">
                {students.map((s) => (
                  <tr key={s._id}>
                    <td className="px-4 py-3 text-sm text-gray-700">{s.fullName}</td>
                    <td className="px-4 py-3 text-sm">
                      <div className="flex gap-2">
                        {STATUSES.map((status) => (
                          <button
                            key={status}
                            type="button"
                            onClick={() => setStatus(s._id, status)}
                            className={cn(
                              'rounded-md px-3 py-1 text-xs font-medium ring-1 ring-inset ring-gray-300 transition-colors',
                              (attendance[s._id] ?? 'PRESENT') === status ? STATUS_STYLES[status] : 'bg-white text-gray-600 hover:bg-gray-50'
                            )}
                          >
                            {status}
                          </button>
                        ))}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div>
            <Button onClick={handleSubmit} isLoading={submitMutation.isPending}>
              {mode === 'edit' ? 'Save Changes' : 'Record Attendance'}
            </Button>
          </div>

          {result && (
            <div className="rounded-lg bg-white shadow-sm ring-1 ring-gray-200">
              <Table columns={resultColumns} data={result.students} rowKey={(r) => r.studentId} />
            </div>
          )}
        </>
      )}
    </div>
  );
}
