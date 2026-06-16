import { useState, type FormEvent } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { enrollStudent, getEnrolledStudents, type EnrolledStudent } from '@/api/logbook';
import { Button, EmptyState, ErrorState, Input, Spinner, Table, type Column } from '@/components/ui';
import { ApiError } from '@/types/api';
import { toast } from '@/store/toast';

interface StudentsTabProps {
  subjectId: string;
  canEnroll: boolean;
}

export function StudentsTab({ subjectId, canEnroll }: StudentsTabProps) {
  const queryClient = useQueryClient();
  const [studentId, setStudentId] = useState('');

  const query = useQuery({
    queryKey: ['logbook', 'students', subjectId],
    queryFn: () => getEnrolledStudents(subjectId),
  });

  const enrollMutation = useMutation({
    mutationFn: (id: string) => enrollStudent(subjectId, id),
    onSuccess: () => {
      toast.success('Student enrolled.');
      setStudentId('');
      void queryClient.invalidateQueries({ queryKey: ['logbook', 'students', subjectId] });
      void queryClient.invalidateQueries({ queryKey: ['logbook', 'progress', subjectId] });
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Unable to enroll student.'),
  });

  function handleEnroll(e: FormEvent) {
    e.preventDefault();
    if (!studentId.trim()) return;
    enrollMutation.mutate(studentId.trim());
  }

  const students = query.data?.data;

  const columns: Column<EnrolledStudent>[] = [
    { header: 'Name', accessor: (s) => s.fullName },
    { header: 'Email', accessor: (s) => s.email },
    { header: 'Role', accessor: (s) => s.role },
  ];

  return (
    <div className="flex flex-col gap-6">
      {canEnroll && (
        <form
          onSubmit={handleEnroll}
          className="flex flex-wrap items-end gap-3 rounded-lg bg-white p-4 shadow-sm ring-1 ring-gray-200"
        >
          <div className="min-w-[260px] flex-1">
            <Input
              label="Enroll student"
              placeholder="Student user ID"
              helperText="Enter the user ID of a STUDENT to enroll them in this subject."
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
            />
          </div>
          <Button type="submit" isLoading={enrollMutation.isPending}>
            Enroll
          </Button>
        </form>
      )}

      {query.isLoading ? (
        <div className="flex justify-center py-12">
          <Spinner />
        </div>
      ) : query.isError ? (
        <ErrorState
          message={query.error instanceof ApiError ? query.error.message : 'Unable to load enrolled students.'}
          onRetry={() => void query.refetch()}
        />
      ) : !students || students.length === 0 ? (
        <EmptyState title="No students enrolled" description="Enroll students to start recording attendance and marks." />
      ) : (
        <Table columns={columns} data={students} rowKey={(s) => s._id} />
      )}
    </div>
  );
}
