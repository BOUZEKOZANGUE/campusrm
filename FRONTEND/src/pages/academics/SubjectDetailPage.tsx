import { useMemo, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { getSubjects } from '@/api/logbook';
import { Button, Spinner } from '@/components/ui';
import { useAuthStore } from '@/store/auth';
import { cn } from '@/utils/cn';
import { OverviewTab } from './tabs/OverviewTab';
import { StudentsTab } from './tabs/StudentsTab';
import { ClassLogsTab } from './tabs/ClassLogsTab';
import { AttendanceTab } from './tabs/AttendanceTab';
import { MarksTab } from './tabs/MarksTab';

type TabId = 'overview' | 'students' | 'class-logs' | 'attendance' | 'marks';

export function SubjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const role = useAuthStore((state) => state.user?.role);
  const userId = useAuthStore((state) => state.user?.userId);
  const [activeTab, setActiveTab] = useState<TabId>('overview');

  const subjectsQuery = useQuery({ queryKey: ['logbook', 'subjects'], queryFn: getSubjects });
  const subject = subjectsQuery.data?.data?.find((s) => s._id === id);

  const tabs = useMemo<{ id: TabId; label: string }[]>(() => {
    const base: { id: TabId; label: string }[] = [{ id: 'overview', label: 'Overview' }];

    if (role === 'FACULTY' || role === 'ADMIN') {
      base.push({ id: 'students', label: 'Students' });
    }

    base.push({ id: 'class-logs', label: 'Class Logs' });

    if (role === 'FACULTY') {
      base.push({ id: 'attendance', label: 'Attendance' });
    }

    if (role === 'FACULTY' || role === 'STUDENT') {
      base.push({ id: 'marks', label: 'Marks' });
    }

    return base;
  }, [role]);

  if (!id) return null;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link to="/academics" className="text-sm text-primary-600 hover:underline">
            ← Back to Academics
          </Link>
          {subjectsQuery.isLoading ? (
            <div className="mt-2">
              <Spinner size="sm" />
            </div>
          ) : (
            <h1 className="mt-1 text-xl font-semibold text-gray-900">
              {subject?.name ?? 'Subject'}
              {subject?.code && <span className="ml-2 text-sm font-normal text-gray-500">{subject.code}</span>}
            </h1>
          )}
        </div>
      </div>

      <div className="flex gap-2 overflow-x-auto border-b border-gray-200">
        {tabs.map((tab) => (
          <Button
            key={tab.id}
            type="button"
            variant="ghost"
            className={cn(
              'rounded-none border-b-2 px-3 py-2',
              activeTab === tab.id ? 'border-primary-600 text-primary-700' : 'border-transparent text-gray-500 hover:text-gray-900'
            )}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
          </Button>
        ))}
      </div>

      {activeTab === 'overview' && <OverviewTab subjectId={id} />}
      {activeTab === 'students' && <StudentsTab subjectId={id} canEnroll={role === 'FACULTY' || role === 'ADMIN'} />}
      {activeTab === 'class-logs' && <ClassLogsTab subjectId={id} canAdd={role === 'FACULTY'} />}
      {activeTab === 'attendance' && <AttendanceTab subjectId={id} />}
      {activeTab === 'marks' && userId && <MarksTab subjectId={id} role={role} currentUserId={userId} />}
    </div>
  );
}
