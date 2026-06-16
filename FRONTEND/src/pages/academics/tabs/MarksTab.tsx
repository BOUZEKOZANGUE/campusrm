import { useEffect, useMemo, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  createAssignment,
  getAssignmentMarks,
  getEnrolledStudents,
  getInternalMarks,
  recordAssignmentMarks,
  recordInternalMarks,
  type Assignment,
  type AssignmentMarkView,
  type AssignmentPayload,
  type InternalMarkComponent,
} from '@/api/logbook';
import { Button, EmptyState, ErrorState, Input, Modal, Select, Spinner, Table, type Column, type SelectOption } from '@/components/ui';
import { HorizontalBarChart } from '@/components/charts/BarChart';
import { DashboardCard } from '@/components/dashboard/DashboardCard';
import { ApiError } from '@/types/api';
import { formatDate } from '@/utils/date';
import { toast } from '@/store/toast';

const COMPONENT_OPTIONS: SelectOption[] = [
  { value: 'QUIZ', label: 'Quiz' },
  { value: 'MIDTERM', label: 'Midterm' },
  { value: 'CA', label: 'Continuous Assessment' },
];

const assignmentSchema = z.object({
  title: z.string().trim().min(1, 'Title is required'),
  description: z.string().trim().optional(),
  dueDate: z.string().min(1, 'Due date is required'),
  maxMarks: z.string().min(1, 'Max marks is required'),
});

type AssignmentFormValues = z.infer<typeof assignmentSchema>;

function CreateAssignmentModal({
  isOpen,
  onClose,
  onSubmit,
  isSubmitting,
}: {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (payload: Omit<AssignmentPayload, 'subjectId'>) => void;
  isSubmitting: boolean;
}) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<AssignmentFormValues>({ resolver: zodResolver(assignmentSchema) });

  useEffect(() => {
    if (isOpen) reset({ title: '', description: '', dueDate: '', maxMarks: '' });
  }, [isOpen, reset]);

  function submit(values: AssignmentFormValues) {
    onSubmit({
      title: values.title,
      description: values.description || undefined,
      dueDate: new Date(values.dueDate).toISOString(),
      maxMarks: Number(values.maxMarks),
    });
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Create Assignment"
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="button" onClick={handleSubmit(submit)} isLoading={isSubmitting}>
            Create
          </Button>
        </>
      }
    >
      <form className="flex flex-col gap-4">
        <Input label="Title" error={errors.title?.message} {...register('title')} />
        <Input label="Description (optional)" error={errors.description?.message} {...register('description')} />
        <div className="grid grid-cols-2 gap-4">
          <Input type="date" label="Due date" error={errors.dueDate?.message} {...register('dueDate')} />
          <Input type="number" min={0} label="Max marks" error={errors.maxMarks?.message} {...register('maxMarks')} />
        </div>
      </form>
    </Modal>
  );
}

interface RecordAssignmentMarksModalProps {
  isOpen: boolean;
  onClose: () => void;
  assignment: Assignment | AssignmentMarkView | null;
  students: { _id: string; fullName: string }[];
  onSubmit: (marks: { studentId: string; marks: number }[]) => void;
  isSubmitting: boolean;
}

function RecordAssignmentMarksModal({ isOpen, onClose, assignment, students, onSubmit, isSubmitting }: RecordAssignmentMarksModalProps) {
  const [marks, setMarks] = useState<Record<string, string>>({});

  if (!assignment) return null;
  const title = 'title' in assignment ? assignment.title : '';

  function submit() {
    const rows = students
      .filter((s) => marks[s._id] !== undefined && marks[s._id] !== '')
      .map((s) => ({ studentId: s._id, marks: Number(marks[s._id]) }));
    if (rows.length === 0) {
      toast.error('Enter marks for at least one student.');
      return;
    }
    onSubmit(rows);
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Record Marks — ${title}`}
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="button" onClick={submit} isLoading={isSubmitting}>
            Save
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-3">
        {students.map((s) => (
          <div key={s._id} className="flex items-center justify-between gap-3">
            <span className="text-sm text-gray-700">{s.fullName}</span>
            <Input
              type="number"
              min={0}
              className="w-28"
              value={marks[s._id] ?? ''}
              onChange={(e) => setMarks((prev) => ({ ...prev, [s._id]: e.target.value }))}
            />
          </div>
        ))}
      </div>
    </Modal>
  );
}

const internalMarkSchema = z.object({
  component: z.enum(['QUIZ', 'MIDTERM', 'CA']),
  marks: z.string().min(1, 'Marks is required'),
  maxMarks: z.string().min(1, 'Max marks is required'),
});

type InternalMarkFormValues = z.infer<typeof internalMarkSchema>;

interface FacultyMarksProps {
  subjectId: string;
}

function FacultyMarks({ subjectId }: FacultyMarksProps) {
  const queryClient = useQueryClient();
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [assignmentFormOpen, setAssignmentFormOpen] = useState(false);
  const [recordingAssignment, setRecordingAssignment] = useState<AssignmentMarkView | null>(null);

  const studentsQuery = useQuery({
    queryKey: ['logbook', 'students', subjectId],
    queryFn: () => getEnrolledStudents(subjectId),
  });
  const students = useMemo(() => studentsQuery.data?.data ?? [], [studentsQuery.data]);

  const internalMarksQuery = useQuery({
    queryKey: ['logbook', 'internal-marks', subjectId, selectedStudentId],
    queryFn: () => getInternalMarks(selectedStudentId, subjectId),
    enabled: !!selectedStudentId,
  });

  const assignmentMarksQuery = useQuery({
    queryKey: ['logbook', 'assignments', subjectId, selectedStudentId || students[0]?._id],
    queryFn: () => getAssignmentMarks(selectedStudentId || students[0]._id, subjectId),
    enabled: students.length > 0,
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<InternalMarkFormValues>({ resolver: zodResolver(internalMarkSchema), defaultValues: { component: 'QUIZ', marks: '', maxMarks: '' } });

  const recordMarksMutation = useMutation({
    mutationFn: (values: InternalMarkFormValues) =>
      recordInternalMarks({
        studentId: selectedStudentId,
        subjectId,
        component: values.component as InternalMarkComponent,
        marks: Number(values.marks),
        maxMarks: Number(values.maxMarks),
      }),
    onSuccess: () => {
      toast.success('Internal marks recorded.');
      reset({ component: 'QUIZ', marks: '', maxMarks: '' });
      void queryClient.invalidateQueries({ queryKey: ['logbook', 'internal-marks', subjectId, selectedStudentId] });
      void queryClient.invalidateQueries({ queryKey: ['logbook', 'progress', subjectId] });
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Unable to record marks.'),
  });

  const createAssignmentMutation = useMutation({
    mutationFn: (payload: Omit<AssignmentPayload, 'subjectId'>) => createAssignment({ subjectId, ...payload }),
    onSuccess: () => {
      toast.success('Assignment created.');
      setAssignmentFormOpen(false);
      void queryClient.invalidateQueries({ queryKey: ['logbook', 'assignments', subjectId] });
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Unable to create assignment.'),
  });

  const recordAssignmentMarksMutation = useMutation({
    mutationFn: ({ assignmentId, marks }: { assignmentId: string; marks: { studentId: string; marks: number }[] }) =>
      recordAssignmentMarks(assignmentId, marks),
    onSuccess: () => {
      toast.success('Assignment marks recorded.');
      setRecordingAssignment(null);
      void queryClient.invalidateQueries({ queryKey: ['logbook', 'assignments', subjectId] });
      void queryClient.invalidateQueries({ queryKey: ['logbook', 'progress', subjectId] });
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Unable to record assignment marks.'),
  });

  const studentOptions: SelectOption[] = useMemo(
    () => students.map((s) => ({ value: s._id, label: s.fullName })),
    [students]
  );

  const internalMarks = internalMarksQuery.data?.data?.[0];
  const assignments = assignmentMarksQuery.data?.data ?? [];

  const assignmentColumns: Column<AssignmentMarkView>[] = [
    { header: 'Title', accessor: (a) => a.title },
    { header: 'Due', accessor: (a) => formatDate(a.dueDate) },
    { header: 'Max marks', accessor: (a) => a.maxMarks },
    { header: 'Class average', accessor: (a) => a.classAverage ?? '—' },
    {
      header: 'Actions',
      accessor: (a) => (
        <Button size="sm" variant="secondary" onClick={() => setRecordingAssignment(a)}>
          Record Marks
        </Button>
      ),
    },
  ];

  if (studentsQuery.isLoading) {
    return (
      <div className="flex justify-center py-12">
        <Spinner />
      </div>
    );
  }

  if (students.length === 0) {
    return <EmptyState title="No students enrolled" description="Enroll students before recording marks." />;
  }

  return (
    <div className="flex flex-col gap-6">
      <DashboardCard title="Student Marks">
        <div className="flex flex-col gap-4">
          <Select label="Student" placeholder="Select a student" options={studentOptions} value={selectedStudentId} onChange={(e) => setSelectedStudentId(e.target.value)} />

          {selectedStudentId && (
            <>
              <form onSubmit={handleSubmit((values) => recordMarksMutation.mutate(values))} className="flex flex-wrap items-end gap-3 rounded-md bg-gray-50 p-3">
                <div className="min-w-[160px]">
                  <Select label="Component" options={COMPONENT_OPTIONS} {...register('component')} />
                </div>
                <Input type="number" min={0} label="Marks" className="w-24" error={errors.marks?.message} {...register('marks')} />
                <Input type="number" min={0} label="Max marks" className="w-28" error={errors.maxMarks?.message} {...register('maxMarks')} />
                <Button type="submit" isLoading={recordMarksMutation.isPending}>
                  Save
                </Button>
              </form>

              {internalMarksQuery.isLoading ? (
                <Spinner />
              ) : internalMarks ? (
                <HorizontalBarChart
                  data={[
                    ...internalMarks.components.map((c) => ({ label: c.component, value: c.marks, max: c.maxMarks, color: 'primary' as const })),
                    { label: 'Total', value: internalMarks.total, max: internalMarks.maxTotal, color: 'green' as const },
                  ]}
                />
              ) : (
                <p className="text-sm text-gray-500">No internal marks recorded for this student yet.</p>
              )}
            </>
          )}
        </div>
      </DashboardCard>

      <DashboardCard title="Assignments" action={<Button size="sm" onClick={() => setAssignmentFormOpen(true)}>New Assignment</Button>}>
        {assignmentMarksQuery.isLoading ? (
          <Spinner />
        ) : assignments.length === 0 ? (
          <EmptyState title="No assignments yet" description="Create an assignment to record marks for enrolled students." />
        ) : (
          <Table columns={assignmentColumns} data={assignments} rowKey={(a) => a.assignmentId} />
        )}
      </DashboardCard>

      <CreateAssignmentModal
        isOpen={assignmentFormOpen}
        onClose={() => setAssignmentFormOpen(false)}
        onSubmit={(payload) => createAssignmentMutation.mutate(payload)}
        isSubmitting={createAssignmentMutation.isPending}
      />

      <RecordAssignmentMarksModal
        key={recordingAssignment?.assignmentId ?? 'none'}
        isOpen={!!recordingAssignment}
        onClose={() => setRecordingAssignment(null)}
        assignment={recordingAssignment}
        students={students}
        onSubmit={(marks) => recordingAssignment && recordAssignmentMarksMutation.mutate({ assignmentId: recordingAssignment.assignmentId, marks })}
        isSubmitting={recordAssignmentMarksMutation.isPending}
      />
    </div>
  );
}

interface StudentMarksProps {
  subjectId: string;
  studentId: string;
}

function StudentMarks({ subjectId, studentId }: StudentMarksProps) {
  const internalQuery = useQuery({
    queryKey: ['logbook', 'internal-marks', subjectId, studentId],
    queryFn: () => getInternalMarks(studentId, subjectId),
  });
  const assignmentsQuery = useQuery({
    queryKey: ['logbook', 'assignments', subjectId, studentId],
    queryFn: () => getAssignmentMarks(studentId, subjectId),
  });

  const internalMarks = internalQuery.data?.data?.[0];
  const assignments = assignmentsQuery.data?.data ?? [];

  const assignmentColumns: Column<AssignmentMarkView>[] = [
    { header: 'Title', accessor: (a) => a.title },
    { header: 'Due', accessor: (a) => formatDate(a.dueDate) },
    { header: 'My marks', accessor: (a) => (a.marks != null ? `${a.marks} / ${a.maxMarks}` : 'Not graded') },
    { header: 'Class average', accessor: (a) => (a.classAverage != null ? `${a.classAverage} / ${a.maxMarks}` : '—') },
  ];

  return (
    <div className="flex flex-col gap-6">
      <DashboardCard title="Internal Marks">
        {internalQuery.isLoading ? (
          <Spinner />
        ) : internalQuery.isError ? (
          <ErrorState
            message={internalQuery.error instanceof ApiError ? internalQuery.error.message : 'Unable to load internal marks.'}
            onRetry={() => void internalQuery.refetch()}
          />
        ) : !internalMarks ? (
          <p className="text-sm text-gray-500">No internal marks recorded yet.</p>
        ) : (
          <HorizontalBarChart
            data={[
              ...internalMarks.components.map((c) => ({ label: c.component, value: c.marks, max: c.maxMarks, color: 'primary' as const })),
              { label: 'Total', value: internalMarks.total, max: internalMarks.maxTotal, color: 'green' as const },
            ]}
          />
        )}
      </DashboardCard>

      <DashboardCard title="Assignment Marks">
        {assignmentsQuery.isLoading ? (
          <Spinner />
        ) : assignmentsQuery.isError ? (
          <ErrorState
            message={assignmentsQuery.error instanceof ApiError ? assignmentsQuery.error.message : 'Unable to load assignment marks.'}
            onRetry={() => void assignmentsQuery.refetch()}
          />
        ) : assignments.length === 0 ? (
          <EmptyState title="No assignments yet" description="Assignments for this subject will appear here." />
        ) : (
          <Table columns={assignmentColumns} data={assignments} rowKey={(a) => a.assignmentId} />
        )}
      </DashboardCard>
    </div>
  );
}

interface MarksTabProps {
  subjectId: string;
  role?: string;
  currentUserId: string;
}

export function MarksTab({ subjectId, role, currentUserId }: MarksTabProps) {
  if (role === 'FACULTY') {
    return <FacultyMarks subjectId={subjectId} />;
  }
  return <StudentMarks subjectId={subjectId} studentId={currentUserId} />;
}
