import { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { createClassLog, getClassLogs, type ClassLog, type ClassLogPayload } from '@/api/logbook';
import { Button, EmptyState, ErrorState, Input, Modal, Spinner, Table, type Column } from '@/components/ui';
import { ApiError } from '@/types/api';
import { formatDate } from '@/utils/date';
import { toast } from '@/store/toast';

const schema = z.object({
  date: z.string().min(1, 'Date is required'),
  period: z.string().min(1, 'Period is required'),
  topic: z.string().trim().min(1, 'Topic is required'),
  lessonConducted: z.string().trim().optional(),
});

type FormValues = z.infer<typeof schema>;

const EMPTY: FormValues = { date: '', period: '', topic: '', lessonConducted: '' };

interface ClassLogModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (payload: Omit<ClassLogPayload, 'subjectId'>) => void;
  isSubmitting: boolean;
}

function ClassLogModal({ isOpen, onClose, onSubmit, isSubmitting }: ClassLogModalProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  useEffect(() => {
    if (isOpen) reset(EMPTY);
  }, [isOpen, reset]);

  function submit(values: FormValues) {
    onSubmit({
      date: values.date,
      period: Number(values.period),
      topic: values.topic,
      lessonConducted: values.lessonConducted || undefined,
    });
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Add Class Log"
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="button" onClick={handleSubmit(submit)} isLoading={isSubmitting}>
            Add
          </Button>
        </>
      }
    >
      <form className="flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-4">
          <Input type="date" label="Date" error={errors.date?.message} {...register('date')} />
          <Input type="number" min={1} label="Period" error={errors.period?.message} {...register('period')} />
        </div>
        <Input label="Topic" error={errors.topic?.message} {...register('topic')} />
        <Input label="Lesson conducted (optional)" error={errors.lessonConducted?.message} {...register('lessonConducted')} />
      </form>
    </Modal>
  );
}

interface ClassLogsTabProps {
  subjectId: string;
  canAdd: boolean;
}

export function ClassLogsTab({ subjectId, canAdd }: ClassLogsTabProps) {
  const queryClient = useQueryClient();
  const [formOpen, setFormOpen] = useState(false);

  const query = useQuery({
    queryKey: ['logbook', 'class-logs', subjectId],
    queryFn: () => getClassLogs(subjectId),
  });

  const createMutation = useMutation({
    mutationFn: (payload: Omit<ClassLogPayload, 'subjectId'>) => createClassLog({ subjectId, ...payload }),
    onSuccess: () => {
      toast.success('Class log added.');
      void queryClient.invalidateQueries({ queryKey: ['logbook', 'class-logs', subjectId] });
      void queryClient.invalidateQueries({ queryKey: ['logbook', 'progress', subjectId] });
      setFormOpen(false);
    },
    onError: (err) => {
      if (err instanceof ApiError && err.status === 409) {
        toast.error(`${err.message} Use the Attendance tab to record attendance for that session.`);
        return;
      }
      toast.error(err instanceof ApiError ? err.message : 'Unable to add class log.');
    },
  });

  const logs = query.data?.data;

  const columns: Column<ClassLog>[] = [
    { header: 'Date', accessor: (l) => formatDate(l.date) },
    { header: 'Period', accessor: (l) => l.period },
    { header: 'Topic', accessor: (l) => l.topic },
    { header: 'Lesson conducted', accessor: (l) => l.lessonConducted || '—' },
  ];

  return (
    <div className="flex flex-col gap-6">
      {canAdd && (
        <div className="flex justify-end">
          <Button onClick={() => setFormOpen(true)}>Add Class Log</Button>
        </div>
      )}

      {query.isLoading ? (
        <div className="flex justify-center py-12">
          <Spinner />
        </div>
      ) : query.isError ? (
        <ErrorState
          message={query.error instanceof ApiError ? query.error.message : 'Unable to load class logs.'}
          onRetry={() => void query.refetch()}
        />
      ) : !logs || logs.length === 0 ? (
        <EmptyState title="No class logs yet" description="Topics covered will appear here once sessions are logged." />
      ) : (
        <Table columns={columns} data={logs} rowKey={(l) => l._id} />
      )}

      <ClassLogModal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        onSubmit={(payload) => createMutation.mutate(payload)}
        isSubmitting={createMutation.isPending}
      />
    </div>
  );
}
