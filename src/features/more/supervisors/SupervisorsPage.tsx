import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Briefcase,
  GraduationCap,
  Mail,
  Pencil,
  Phone,
  Plus,
  Trash2,
  Users,
} from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { z } from 'zod';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { Input, Select } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { useAuth } from '@/features/auth/AuthContext';
import { db } from '@/lib/dexie';
import { deleteSupervisor, saveSupervisor } from '@/services/dataService';
import type { SupervisorRecord } from '@/types/database';
import { formatSafeMailtoHref, formatSafePhoneHref } from '@/utils/sanitize';
import { supervisorSchema } from '@/utils/validation';

type SupervisorValues = z.infer<typeof supervisorSchema>;

export function SupervisorsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<SupervisorRecord | null>(null);
  const [deleting, setDeleting] = useState<SupervisorRecord | null>(null);

  const supervisors = useLiveQuery(
    async () => {
      if (!user) return [];
      return db.supervisors.where('user_id').equals(user.id).toArray();
    },
    [user?.id],
    []
  );

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<SupervisorValues>({
    resolver: zodResolver(supervisorSchema),
    defaultValues: {
      supervisor_type: 'industrial',
      full_name: '',
      organization: '',
      designation: '',
      phone: '',
      email: '',
    },
  });

  const openModal = (supervisor: SupervisorRecord | null) => {
    setEditing(supervisor);
    if (supervisor) {
      reset({
        supervisor_type: supervisor.supervisor_type,
        full_name: supervisor.full_name,
        organization: supervisor.organization,
        designation: supervisor.designation ?? '',
        phone: supervisor.phone ?? '',
        email: supervisor.email ?? '',
      });
    } else {
      reset({
        supervisor_type: 'industrial',
        full_name: '',
        organization: '',
        designation: '',
        phone: '',
        email: '',
      });
    }
    setModalOpen(true);
  };

  const onSubmit = async (values: SupervisorValues) => {
    if (!user) return;
    await saveSupervisor(user.id, {
      id: editing?.id,
      supervisor_type: values.supervisor_type,
      full_name: values.full_name,
      organization: values.organization,
      designation: values.designation || null,
      phone: values.phone || null,
      email: values.email || null,
    });
    showToast(
      editing ? 'Supervisor updated.' : 'Supervisor added.',
      'success'
    );
    setModalOpen(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-xs text-[var(--ih-text-secondary)]">
          Store your industrial and school supervisor contacts for easy reference.
        </p>
        <Button
          size="sm"
          leftIcon={<Plus className="h-4 w-4" />}
          onClick={() => openModal(null)}
        >
          Add Supervisor
        </Button>
      </div>

      {supervisors.length === 0 ? (
        <EmptyState
          icon={<Users className="h-5 w-5" />}
          title="No supervisors added yet"
          description="Add your Industrial Supervisor and School Supervisor contact details here."
          action={
            <Button
              size="sm"
              leftIcon={<Plus className="h-4 w-4" />}
              onClick={() => openModal(null)}
            >
              Add First Supervisor
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {supervisors.map((sup) => {
            const telHref = formatSafePhoneHref(sup.phone);
            const mailHref = formatSafeMailtoHref(sup.email);
            const primaryContactHref = telHref ?? mailHref;

            return (
              <Card key={sup.id} className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[var(--ih-primary-soft)] text-[var(--ih-primary)]">
                      {sup.supervisor_type === 'industrial' ? (
                        <Briefcase className="h-5 w-5" />
                      ) : (
                        <GraduationCap className="h-5 w-5" />
                      )}
                    </span>
                    <div>
                      <Badge variant="primary" className="mb-1">
                        {sup.supervisor_type === 'industrial'
                          ? 'Industrial Supervisor'
                          : 'School Supervisor'}
                      </Badge>
                      <h2 className="text-base font-bold text-[var(--ih-text)]">
                        {sup.full_name}
                      </h2>
                      <p className="text-xs text-[var(--ih-text-secondary)]">
                        {sup.designation ? `${sup.designation} • ` : ''}
                        {sup.organization}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openModal(sup)}
                      aria-label="Edit supervisor"
                      className="rounded-lg p-2 text-[var(--ih-text-secondary)] hover:bg-[var(--ih-surface-muted)]"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleting(sup)}
                      aria-label="Delete supervisor"
                      className="rounded-lg p-2 text-[var(--ih-danger)] hover:bg-[var(--ih-danger-soft)]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5 text-xs text-[var(--ih-text-secondary)]">
                  {sup.phone && (
                    <div className="flex items-center gap-2">
                      <Phone className="h-3.5 w-3.5 text-[var(--ih-primary)]" />
                      <span>{sup.phone}</span>
                    </div>
                  )}
                  {sup.email && (
                    <div className="flex items-center gap-2">
                      <Mail className="h-3.5 w-3.5 text-[var(--ih-primary)]" />
                      <span>{sup.email}</span>
                    </div>
                  )}
                </div>

                {primaryContactHref && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {telHref && (
                      <a href={telHref} className="flex-1">
                        <Button fullWidth size="sm">
                          Call Supervisor
                        </Button>
                      </a>
                    )}
                    {mailHref && (
                      <a href={mailHref} className="flex-1">
                        <Button
                          fullWidth
                          size="sm"
                          variant={telHref ? 'outline' : 'primary'}
                        >
                          Email Supervisor
                        </Button>
                      </a>
                    )}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Supervisor' : 'Add Supervisor'}
        subtitle="Supervisor details are saved privately under your student account."
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <Select
            label="Supervisor Category"
            error={errors.supervisor_type?.message}
            {...register('supervisor_type')}
          >
            <option value="industrial">Industrial Supervisor</option>
            <option value="school">School Supervisor</option>
          </Select>

          <Input
            label="Full Name"
            error={errors.full_name?.message}
            {...register('full_name')}
          />

          <Input
            label="Organization / Institution Department"
            error={errors.organization?.message}
            {...register('organization')}
          />

          <Input
            label="Position / Designation (optional)"
            error={errors.designation?.message}
            {...register('designation')}
          />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label="Phone Number (optional)"
              type="tel"
              error={errors.phone?.message}
              {...register('phone')}
            />
            <Input
              label="Email Address (optional)"
              type="email"
              error={errors.email?.message}
              {...register('email')}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={isSubmitting}>
              {editing ? 'Save Changes' : 'Save Supervisor'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete Supervisor"
        description={
          deleting ? `Remove ${deleting.full_name} from your supervisors?` : ''
        }
        onClose={() => setDeleting(null)}
        onConfirm={async () => {
          if (!user || !deleting) return;
          await deleteSupervisor(user.id, deleting.id);
          showToast('Supervisor removed.', 'success');
          setDeleting(null);
        }}
      />
    </div>
  );
}