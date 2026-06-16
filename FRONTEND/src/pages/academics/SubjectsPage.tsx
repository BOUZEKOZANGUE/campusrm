import { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link } from 'react-router-dom';
import {
  getSubjects,
  createSubject,
  updateSubject,
  type Subject,
  type SubjectPayload,
  type SubjectUpdatePayload,
} from '@/api/logbook';
import { Badge, Button, Input, Modal, Select, Table, Spinner, ErrorState, EmptyState, type Column } from '@/components/ui';
import { ApiError } from '@/types/api';
import { useAuthStore } from '@/store/auth';
import { toast } from '@/store/toast';

const createSchema = z.object({
  name: z.string().trim().min(1, 'Name is required'),
  code: z.string().trim().optional(),
  facultyId: z.string().trim().min(1, 'Faculty user ID is required'),
  level: z.string().trim().optional(),
  program: z.string().trim().optional(),
  totalPlannedSessions: z.string().trim().optional(),
});

type CreateValues = z.infer<typeof createSchema>;

const EMPTY_CREATE: CreateValues = {
  name: '',
  code: '',
  facultyId: '',
  level: '',
  program: '',
  totalPlannedSessions: '',
};

interface CreateSubjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (payload: SubjectPayload) => void;
  isSubmitting: boolean;
}

function CreateSubjectModal({ isOpen, onClose, onSubmit, isSubmitting }: CreateSubjectModalProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateValues>({ resolver: zodResolver(createSchema) });

  useEffect(() => {
    if (isOpen) reset(EMPTY_CREATE);
  }, [isOpen, reset]);

  function submit(values: CreateValues) {
    onSubmit({
      name: values.name,
      code: values.code || undefined,
      facultyId: values.facultyId,
      level: values.level || undefined,
      program: values.program || undefined,
      totalPlannedSessions: values.totalPlannedSessions ? Number(values.totalPlannedSessions) : undefined,
    });
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Create Subject"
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
        <Input label="Subject name" error={errors.name?.message} {...register('name')} />
        <div className="grid grid-cols-2 gap-4">
          <Input label="Code" error={errors.code?.message} {...register('code')} />
          <Input
            label="Faculty user ID"
            placeholder="ObjectId of the FACULTY user"
            error={errors.facultyId?.message}
            helperText="The user ID of the faculty member who owns this subject."
            {...register('facultyId')}
          />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Input label="Level" error={errors.level?.message} {...register('level')} />
          <Input label="Program" error={errors.program?.message} {...register('program')} />
        </div>
        <Input
          type="number"
          min={0}
          label="Total planned sessions"
          error={errors.totalPlannedSessions?.message}
          {...register('totalPlannedSessions')}
        />
      </form>
    </Modal>
  );
}

const editSchema = z.object({
  name: z.string().trim().min(1, 'Name is required'),
  code: z.string().trim().optional(),
  level: z.string().trim().optional(),
  program: z.string().trim().optional(),
  totalPlannedSessions: z.string().trim().optional(),
  isActive: z.string(),
});

type EditValues = z.infer<typeof editSchema>;

function subjectToEditValues(subject: Subject): EditValues {
  return {
    name: subject.name,
    code: subject.code ?? '',
    level: subject.level ?? '',
    program: subject.program ?? '',
    totalPlannedSessions: subject.totalPlannedSessions != null ? String(subject.totalPlannedSessions) : '',
    isActive: subject.isActive === false ? 'false' : 'true',
  };
}

const ACTIVE_OPTIONS = [
  { value: 'true', label: 'Active' },
  { value: 'false', label: 'Inactive' },
];

interface EditSubjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  subject: Subject | null;
  onSubmit: (payload: SubjectUpdatePayload) => void;
  isSubmitting: boolean;
}

function EditSubjectModal({ isOpen, onClose, subject, onSubmit, isSubmitting }: EditSubjectModalProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<EditValues>({ resolver: zodResolver(editSchema) });

  useEffect(() => {
    if (isOpen && subject) reset(subjectToEditValues(subject));
  }, [isOpen, subject, reset]);

  function submit(values: EditValues) {
    onSubmit({
      name: values.name,
      code: values.code || undefined,
      level: values.level || undefined,
      program: values.program || undefined,
      totalPlannedSessions: values.totalPlannedSessions ? Number(values.totalPlannedSessions) : undefined,
      isActive: values.isActive === 'true',
    });
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Edit Subject"
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="button" onClick={handleSubmit(submit)} isLoading={isSubmitting}>
            Save changes
          </Button>
        </>
      }
    >
      <form className="flex flex-col gap-4">
        <Input label="Subject name" error={errors.name?.message} {...register('name')} />
        <div className="grid grid-cols-2 gap-4">
          <Input label="Code" error={errors.code?.message} {...register('code')} />
          <Select label="Status" options={ACTIVE_OPTIONS} {...register('isActive')} />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Input label="Level" error={errors.level?.message} {...register('level')} />
          <Input label="Program" error={errors.program?.message} {...register('program')} />
        </div>
        <Input
          type="number"
          min={0}
          label="Total planned sessions"
          helperText="Used to calculate % syllabus covered."
          error={errors.totalPlannedSessions?.message}
          {...register('totalPlannedSessions')}
        />
      </form>
    </Modal>
  );
}

export function SubjectsPage() {
  const queryClient = useQueryClient();
  const role = useAuthStore((state) => state.user?.role);
  const [createOpen, setCreateOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null);

  const query = useQuery({ queryKey: ['logbook', 'subjects'], queryFn: getSubjects });

  const createMutation = useMutation({
    mutationFn: createSubject,
    onSuccess: () => {
      toast.success('Subject created.');
      void queryClient.invalidateQueries({ queryKey: ['logbook', 'subjects'] });
      setCreateOpen(false);
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Unable to create subject.'),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: SubjectUpdatePayload }) => updateSubject(id, payload),
    onSuccess: () => {
      toast.success('Subject updated.');
      void queryClient.invalidateQueries({ queryKey: ['logbook', 'subjects'] });
      setEditingSubject(null);
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Unable to update subject.'),
  });

  const subjects = query.data?.data;
  const canEdit = role === 'FACULTY' || role === 'ADMIN';

  const columns: Column<Subject>[] = [
    {
      header: 'Subject',
      accessor: (s) => (
        <div>
          <p className="font-medium text-gray-900">{s.name}</p>
          {s.code && <p className="text-xs text-gray-500">{s.code}</p>}
        </div>
      ),
    },
    ...(role === 'ADMIN'
      ? [{ header: 'Faculty', accessor: (s: Subject) => (typeof s.faculty === 'string' ? s.faculty : s.faculty.fullName) }]
      : []),
    { header: 'Level / Program', accessor: (s) => [s.level, s.program].filter(Boolean).join(' / ') || '—' },
    { header: 'Planned sessions', accessor: (s) => s.totalPlannedSessions ?? 0 },
    {
      header: 'Status',
      accessor: (s) => <Badge color={s.isActive === false ? 'gray' : 'green'}>{s.isActive === false ? 'Inactive' : 'Active'}</Badge>,
    },
    {
      header: 'Actions',
      accessor: (s) => (
        <div className="flex gap-2">
          <Link to={`/academics/subjects/${s._id}`}>
            <Button size="sm" variant="secondary">
              Open
            </Button>
          </Link>
          {canEdit && (
            <Button size="sm" variant="secondary" onClick={() => setEditingSubject(s)}>
              Edit
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Academics</h1>
          <p className="text-sm text-gray-500">
            {role === 'STUDENT'
              ? 'Subjects you are enrolled in.'
              : role === 'FACULTY'
                ? 'Subjects you teach. Open a subject to manage attendance, class logs and marks.'
                : 'Subjects across the campus.'}
          </p>
        </div>
        {role === 'ADMIN' && <Button onClick={() => setCreateOpen(true)}>Create Subject</Button>}
      </div>

      {query.isLoading ? (
        <div className="flex justify-center py-12">
          <Spinner />
        </div>
      ) : query.isError ? (
        <ErrorState
          message={query.error instanceof ApiError ? query.error.message : 'Unable to load subjects.'}
          onRetry={() => void query.refetch()}
        />
      ) : !subjects || subjects.length === 0 ? (
        <EmptyState
          title="No subjects found"
          description={
            role === 'STUDENT'
              ? 'You are not enrolled in any subjects yet.'
              : role === 'FACULTY'
                ? 'No subjects have been assigned to you yet.'
                : 'No subjects have been created yet.'
          }
        />
      ) : (
        <Table columns={columns} data={subjects} rowKey={(s) => s._id} />
      )}

      <CreateSubjectModal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        onSubmit={(payload) => createMutation.mutate(payload)}
        isSubmitting={createMutation.isPending}
      />

      <EditSubjectModal
        isOpen={!!editingSubject}
        onClose={() => setEditingSubject(null)}
        subject={editingSubject}
        onSubmit={(payload) => editingSubject && updateMutation.mutate({ id: editingSubject._id, payload })}
        isSubmitting={updateMutation.isPending}
      />
    </div>
  );
}
