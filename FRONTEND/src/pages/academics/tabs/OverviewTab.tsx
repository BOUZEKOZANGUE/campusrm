import { useQuery } from '@tanstack/react-query';
import { getSubjectProgress } from '@/api/logbook';
import { Badge, ErrorState, Spinner, StatCard, Table, type Column } from '@/components/ui';
import { HorizontalBarChart, ProgressBar } from '@/components/charts/BarChart';
import { DashboardCard } from '@/components/dashboard/DashboardCard';
import { ApiError } from '@/types/api';
import { formatDate } from '@/utils/date';
import type { AssignmentMarkView, RosterAttendanceSummary } from '@/api/logbook';

interface OverviewTabProps {
  subjectId: string;
}

export function OverviewTab({ subjectId }: OverviewTabProps) {
  const query = useQuery({ queryKey: ['logbook', 'progress', subjectId], queryFn: () => getSubjectProgress(subjectId) });

  if (query.isLoading) {
    return (
      <div className="flex justify-center py-12">
        <Spinner />
      </div>
    );
  }

  if (query.isError || !query.data?.data) {
    return (
      <ErrorState
        message={query.error instanceof ApiError ? query.error.message : 'Unable to load course progress.'}
        onRetry={() => void query.refetch()}
      />
    );
  }

  const progress = query.data.data;
  const { subject, topicsCovered, percentComplete, classAverageAttendance } = progress;

  const assignmentColumns: Column<AssignmentMarkView>[] = [
    { header: 'Assignment', accessor: (a) => a.title },
    { header: 'Due', accessor: (a) => formatDate(a.dueDate) },
    { header: 'My marks', accessor: (a) => (a.marks != null ? `${a.marks} / ${a.maxMarks}` : 'Not graded') },
    { header: 'Class average', accessor: (a) => (a.classAverage != null ? `${a.classAverage} / ${a.maxMarks}` : '—') },
  ];

  const rosterColumns: Column<RosterAttendanceSummary>[] = [
    { header: 'Student', accessor: (s) => s.fullName },
    { header: 'Present', accessor: (s) => s.present },
    { header: 'Late', accessor: (s) => s.late },
    { header: 'Absent', accessor: (s) => s.absent },
    { header: 'Total', accessor: (s) => s.total },
    {
      header: 'Attendance %',
      accessor: (s) => <Badge color={s.percent < 75 ? 'red' : 'green'}>{s.percent}%</Badge>,
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Topics Covered"
          value={subject.totalPlannedSessions > 0 ? `${topicsCovered} / ${subject.totalPlannedSessions}` : topicsCovered}
          icon="clipboard"
          accent="primary"
        />
        <StatCard
          label="Syllabus Covered"
          value={percentComplete != null ? `${percentComplete}%` : '—'}
          icon="chart"
          accent="green"
          hint={percentComplete == null ? 'Set total planned sessions to track this.' : undefined}
        />
        <StatCard label="Class Average Attendance" value={`${classAverageAttendance}%`} icon="users" accent="yellow" />
      </div>

      {percentComplete != null && (
        <DashboardCard title="Syllabus Progress">
          <ProgressBar percent={percentComplete} color="green" valueLabel={`${topicsCovered} of ${subject.totalPlannedSessions} sessions`} />
        </DashboardCard>
      )}

      {progress.myAttendance && (
        <DashboardCard title="My Attendance">
          <ProgressBar
            percent={progress.myAttendance.percent}
            color={progress.myAttendance.percent < 75 ? 'red' : 'green'}
            valueLabel={`${progress.myAttendance.percent}% (Present ${progress.myAttendance.present}, Late ${progress.myAttendance.late}, Absent ${progress.myAttendance.absent} of ${progress.myAttendance.total})`}
          />
        </DashboardCard>
      )}

      {progress.internalMarks && (
        <DashboardCard title="My Internal Marks">
          <HorizontalBarChart
            data={[
              ...progress.internalMarks.components.map((c) => ({
                label: c.component,
                value: c.marks,
                max: c.maxMarks,
                color: 'primary' as const,
              })),
              {
                label: 'Total',
                value: progress.internalMarks.total,
                max: progress.internalMarks.maxTotal,
                color: 'green' as const,
              },
            ]}
          />
        </DashboardCard>
      )}

      {progress.assignmentMarks && progress.assignmentMarks.length > 0 && (
        <DashboardCard title="My Assignment Marks">
          <Table columns={assignmentColumns} data={progress.assignmentMarks} rowKey={(a) => a.assignmentId} />
        </DashboardCard>
      )}

      {progress.classAttendance && progress.classAttendance.length > 0 && (
        <>
          <DashboardCard title="Class Attendance Trend">
            <HorizontalBarChart
              data={progress.classAttendance.map((s) => ({
                label: s.fullName,
                value: s.percent,
                max: 100,
                color: s.percent < 75 ? ('red' as const) : ('primary' as const),
              }))}
            />
          </DashboardCard>
          <DashboardCard title="Class Roster">
            <Table columns={rosterColumns} data={progress.classAttendance} rowKey={(s) => s.studentId} />
          </DashboardCard>
        </>
      )}
    </div>
  );
}
