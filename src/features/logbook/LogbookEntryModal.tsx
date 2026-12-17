import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Sparkles } from 'lucide-react';
import type { z } from 'zod';
import { Button } from '@/components/ui/Button';
import { Input, Textarea } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { LogbookAiModal } from '@/features/ai-assistant/LogbookAiModal';
import { useAuth } from '@/features/auth/AuthContext';
import { saveLogbookEntry } from '@/services/dataService';
import type { LogbookEntryRecord } from '@/types/database';
import { logbookEntrySchema } from '@/utils/validation';

type LogbookFormValues = z.infer<typeof logbookEntrySchema>;

interface LogbookEntryModalProps {
  open: boolean;
  onClose: () => void;
  internshipStartDate?: string | null;
  defaultDate: string;
  editingEntry: LogbookEntryRecord | null;
}

export function LogbookEntryModal({
  open,
  onClose,
  internshipStartDate,
  defaultDate,
  editingEntry,
}: LogbookEntryModalProps) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [aiAssisted, setAiAssisted] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LogbookFormValues>({
    resolver: zodResolver(logbookEntrySchema),
    defaultValues: {
      entry_date: defaultDate,
      title: '',
      description: '',
      hours_spent: undefined,
    },
  });

  useEffect(() => {
    if (!open) return;
    setSubmitError(null);
    if (editingEntry) {
      reset({
        entry_date: editingEntry.entry_date,
        title: editingEntry.title,
        description: editingEntry.description,
        hours_spent: editingEntry.hours_spent ?? undefined,
      });
      setAiAssisted(editingEntry.ai_assisted);
    } else {
      reset({
        entry_date: defaultDate,
        title: '',
        description: '',
        hours_spent: undefined,
      });
      setAiAssisted(false);
    }
  }, [open, editingEntry, defaultDate, reset]);

  const descriptionValue = watch('description') ?? '';

  const onSubmit = async (values: LogbookFormValues) => {
    if (!user) return;
    setSubmitError(null);

    try {
      await saveLogbookEntry(user.id, internshipStartDate, {
        id: editingEntry?.id,
        entry_date: values.entry_date,
        title: values.title,
        description: values.description,
        hours_spent:
          typeof values.hours_spent === 'number' && !Number.isNaN(values.hours_spent)
            ? values.hours_spent
            : null,
        ai_assisted: aiAssisted,
      });
      showToast(
        editingEntry ? 'Logbook entry updated.' : 'Logbook entry saved.',
        'success'
      );
      onClose();
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Unable to save logbook entry.'
      );
    }
  };

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        title={editingEntry ? 'Edit Logbook Entry' : 'New Logbook Entry'}
        subtitle="Record your activities for a Monday–Friday working day."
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
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label="Working Date"
              type="date"
              error={errors.entry_date?.message}
              {...register('entry_date')}
            />
            <Input
              label="Hours Spent (optional)"
              type="number"
              step="0.5"
              min="0.5"
              max="24"
              error={errors.hours_spent?.message}
              {...register('hours_spent')}
            />
          </div>

          <Input
            label="Activity Title"
            error={errors.title?.message}
            {...register('title')}
          />

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[var(--ih-text-secondary)]">
                Activity Description
              </span>
              <button
                type="button"
                onClick={() => setAiModalOpen(true)}
                className="inline-flex items-center gap-1 rounded-xl bg-[var(--ih-primary-soft)] px-2.5 py-1 text-xs font-semibold text-[var(--ih-primary)] hover:bg-[var(--ih-primary-tint)]"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Improve with Gemini AI
              </button>
            </div>
            <Textarea
              label=""
              rows={5}
              hint="Describe the actual tasks you performed. You manage and edit entries independently."
              error={errors.description?.message}
              {...register('description')}
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" loading={isSubmitting}>
              {editingEntry ? 'Save Changes' : 'Save Entry'}
            </Button>
          </div>
        </form>
      </Modal>

      <LogbookAiModal
        open={aiModalOpen}
        onClose={() => setAiModalOpen(false)}
        initialText={descriptionValue}
        onApply={(improved) => {
          setValue('description', improved, { shouldValidate: true });
          setAiAssisted(true);
          setAiModalOpen(false);
        }}
      />
    </>
  );
}