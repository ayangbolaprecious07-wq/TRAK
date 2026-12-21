import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Check, LoaderCircle, Sparkles } from 'lucide-react';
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

export function LogbookEntryModal({ open, onClose, internshipStartDate, defaultDate, editingEntry }: LogbookEntryModalProps) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [aiAssisted, setAiAssisted] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const { register, handleSubmit, reset, watch, setValue, formState: { errors, isSubmitting } } = useForm<LogbookFormValues>({
    resolver: zodResolver(logbookEntrySchema),
    defaultValues: { entry_date: defaultDate, title: '', description: '' },
  });

  useEffect(() => {
    if (!open) return;
    setSubmitError(null);
    reset(editingEntry
      ? { entry_date: editingEntry.entry_date, title: editingEntry.title, description: editingEntry.description }
      : { entry_date: defaultDate, title: '', description: '' });
    setAiAssisted(editingEntry?.ai_assisted ?? false);
  }, [open, editingEntry, defaultDate, reset]);

  const onSubmit = async (values: LogbookFormValues) => {
    if (!user) return;
    setSubmitError(null);
    try {
      await saveLogbookEntry(user.id, internshipStartDate, {
        id: editingEntry?.id,
        entry_date: values.entry_date,
        title: values.title,
        description: values.description,
        hours_spent: editingEntry?.hours_spent ?? null,
        ai_assisted: aiAssisted,
      });
      showToast(editingEntry ? 'Logbook entry updated.' : 'Logbook entry saved.', 'success');
      onClose();
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to save logbook entry.');
    }
  };

  return <>
    <Modal open={open} onClose={onClose} title={editingEntry ? 'Edit Logbook Entry' : 'New Logbook Entry'} subtitle="Record your activities for a Monday–Friday working day.">
      {submitError && <p role="alert" className="mb-3 text-sm text-[var(--ih-danger)]">{submitError}</p>}
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <Input label="Working Date" type="date" error={errors.entry_date?.message} {...register('entry_date')} />
        <Input label="Activity Title" error={errors.title?.message} {...register('title')} />
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[var(--ih-text-secondary)]">Activity Description</span>
            <button type="button" onClick={() => setAiModalOpen(true)} className="inline-flex items-center gap-1 rounded-xl bg-[var(--ih-primary-soft)] px-2.5 py-1 text-xs font-semibold text-[var(--ih-primary)]">
              <Sparkles className="h-3.5 w-3.5" /> Improve with Gemini AI
            </button>
          </div>
          <Textarea label="" rows={5} hint="Describe the tasks you performed." error={errors.description?.message} {...register('description')} />
        </div>
        <div className="sticky bottom-0 flex items-center justify-end gap-3 border-t border-[var(--ih-border)] bg-[var(--ih-surface)] py-3">
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <button type="submit" disabled={isSubmitting} aria-label={editingEntry ? 'Save changes' : 'Save entry'} title={editingEntry ? 'Save changes' : 'Save entry'} className="flex h-12 w-12 items-center justify-center rounded-full bg-[#163F9E] text-white shadow-md hover:bg-[#113280] disabled:opacity-60">
            {isSubmitting ? <LoaderCircle className="h-6 w-6 animate-spin motion-reduce:animate-none" /> : <Check className="h-6 w-6" strokeWidth={3} />}
          </button>
        </div>
      </form>
    </Modal>
    <LogbookAiModal open={aiModalOpen} onClose={() => setAiModalOpen(false)} initialText={watch('description') ?? ''} onApply={(improved) => {
      setValue('description', improved, { shouldValidate: true });
      setAiAssisted(true);
      setAiModalOpen(false);
    }} />
  </>;
}

