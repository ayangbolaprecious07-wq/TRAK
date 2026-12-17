import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { z } from 'zod';
import { Button } from '@/components/ui/Button';
import { Input, Select, Textarea } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { useAuth } from '@/features/auth/AuthContext';
import { saveTask } from '@/services/dataService';
import type { TaskRecord } from '@/types/database';
import { taskSchema } from '@/utils/validation';

type TaskValues = z.infer<typeof taskSchema>;

interface TaskModalProps {
  open: boolean;
  onClose: () => void;
  editingTask: TaskRecord | null;
}

export function TaskModal({ open, onClose, editingTask }: TaskModalProps) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<TaskValues>({
    resolver: zodResolver(taskSchema),
    defaultValues: {
      title: '',
      description: '',
      due_date: '',
      due_time: '',
      priority: 'medium',
    },
  });

  useEffect(() => {
    if (!open) return;
    setSubmitError(null);
    if (editingTask) {
      reset({
        title: editingTask.title,
        description: editingTask.description ?? '',
        due_date: editingTask.due_date ?? '',
        due_time: editingTask.due_time ?? '',
        priority: editingTask.priority,
      });
    } else {
      reset({
        title: '',
        description: '',
        due_date: '',
        due_time: '',
        priority: 'medium',
      });
    }
  }, [open, editingTask, reset]);

  const onSubmit = async (values: TaskValues) => {
    if (!user) return;
    setSubmitError(null);
    try {
      await saveTask(user.id, {
        id: editingTask?.id,
        title: values.title,
        description: values.description || null,
        due_date: values.due_date || null,
        due_time: values.due_time || null,
        priority: values.priority,
      });
      showToast(editingTask ? 'Task updated.' : 'Task created.', 'success');
      onClose();
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Unable to save task.'
      );
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingTask ? 'Edit Task' : 'New Activity / Task'}
    >
      {submitError && (
        <div
          role="alert"
          className="mb-3 rounded-2xl border border-rose-500/30 bg-[var(--ih-danger-soft)] px-3.5 py-2.5 text-xs font-medium text-[var(--ih-danger)]"
        >
          {submitError}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <Input
          label="Task Title"
          error={errors.title?.message}
          {...register('title')}
        />

        <Textarea
          label="Description (optional)"
          rows={3}
          error={errors.description?.message}
          {...register('description')}
        />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Input
            label="Deadline Date"
            type="date"
            error={errors.due_date?.message}
            {...register('due_date')}
          />
          <Input
            label="Time (optional)"
            type="time"
            error={errors.due_time?.message}
            {...register('due_time')}
          />
        </div>

        <Select
          label="Priority"
          error={errors.priority?.message}
          {...register('priority')}
        >
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </Select>

        <div className="flex justify-end gap-2.5 pt-2">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={isSubmitting}>
            {editingTask ? 'Save Changes' : 'Add Task'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}