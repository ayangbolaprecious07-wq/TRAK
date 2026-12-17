import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { z } from 'zod';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { useAuth } from '@/features/auth/AuthContext';
import { saveInternshipInformation } from '@/services/dataService';
import type { InternshipInformationRecord } from '@/types/database';
import { internshipInfoSchema } from '@/utils/validation';

type InternshipValues = z.infer<typeof internshipInfoSchema>;

interface InternshipInfoModalProps {
  open: boolean;
  onClose: () => void;
  initialValue: InternshipInformationRecord | null;
}

export function InternshipInfoModal({
  open,
  onClose,
  initialValue,
}: InternshipInfoModalProps) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<InternshipValues>({
    resolver: zodResolver(internshipInfoSchema),
    defaultValues: {
      institution_name: '',
      course_of_study: '',
      company_name: '',
      start_date: '',
      end_date: '',
      location: '',
    },
  });

  useEffect(() => {
    if (!open) return;
    setSubmitError(null);
    if (initialValue) {
      reset({
        institution_name: initialValue.institution_name,
        course_of_study: initialValue.course_of_study,
        company_name: initialValue.company_name,
        start_date: initialValue.start_date,
        end_date: initialValue.end_date,
        location: initialValue.location,
      });
    } else {
      reset({
        institution_name: '',
        course_of_study: '',
        company_name: '',
        start_date: '',
        end_date: '',
        location: '',
      });
    }
  }, [open, initialValue, reset]);

  const onSubmit = async (values: InternshipValues) => {
    if (!user) return;
    setSubmitError(null);
    try {
      await saveInternshipInformation(user.id, values);
      showToast('Internship information saved.', 'success');
      onClose();
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'Unable to save internship information.'
      );
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Internship Information"
      subtitle="Provide your academic and placement details."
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
          label="Institution Name"
          error={errors.institution_name?.message}
          {...register('institution_name')}
        />

        <Input
          label="Course of Study"
          error={errors.course_of_study?.message}
          {...register('course_of_study')}
        />

        <Input
          label="Company / Organization Name"
          error={errors.company_name?.message}
          {...register('company_name')}
        />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Input
            label="Internship Start Date"
            type="date"
            error={errors.start_date?.message}
            {...register('start_date')}
          />
          <Input
            label="Internship End Date"
            type="date"
            error={errors.end_date?.message}
            {...register('end_date')}
          />
        </div>

        <Input
          label="Internship Location"
          error={errors.location?.message}
          {...register('location')}
        />

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={isSubmitting}>
            Save Information
          </Button>
        </div>
      </form>
    </Modal>
  );
}