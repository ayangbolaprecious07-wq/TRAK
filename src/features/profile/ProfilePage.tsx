import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Bell,
  Briefcase,
  ChevronRight,
  DatabaseBackup,
  HelpCircle,
  LayoutGrid,
  LogOut,
  Moon,
  Sun,
  Trash2,
  User as UserIcon,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import type { z } from 'zod';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { useAuth } from '@/features/auth/AuthContext';
import { useTheme } from '@/hooks/useTheme';
import { db, clearUserLocalData } from '@/lib/dexie';
import { getSupabaseClient } from '@/lib/supabase';
import { saveUserPreferences, upsertProfile } from '@/services/dataService';
import { getInitials } from '@/utils/sanitize';
import { profileSchema } from '@/utils/validation';
import { BackupModal } from './BackupModal';
import { InternshipInfoModal } from './InternshipInfoModal';

type ProfileFormValues = z.infer<typeof profileSchema>;

export function ProfilePage() {
  const { user, profile, preferences, signOut } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const internship = useLiveQuery(
    async () => {
      if (!user) return null;
      return (
        (await db.internship_information
          .where('user_id')
          .equals(user.id)
          .first()) ?? null
      );
    },
    [user?.id],
    null
  );

  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [internshipOpen, setInternshipOpen] = useState(false);
  const [backupOpen, setBackupOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: { full_name: '', phone: '' },
  });

  useEffect(() => {
    if (!editProfileOpen) return;
    reset({
      full_name: profile?.full_name ?? '',
      phone: profile?.phone ?? '',
    });
  }, [editProfileOpen, profile, reset]);

  const handleSaveProfile = async (values: ProfileFormValues) => {
    if (!user) return;
    await upsertProfile(user.id, {
      full_name: values.full_name,
      email: profile?.email ?? user.email ?? '',
      phone: values.phone || null,
    });
    showToast('Profile updated.', 'success');
    setEditProfileOpen(false);
  };

  const handleToggleAppearance = async () => {
    const nextTheme = theme === 'light' ? 'dark' : 'light';
    toggleTheme();
    if (user) {
      await saveUserPreferences(user.id, { theme: nextTheme });
    }
  };
  const handleDeleteAccount = async () => {
  if (!user || isDeleting) return;

  setIsDeleting(true);

  try {
    // Call the Supabase Edge Function
    const supabase = getSupabaseClient();

    const { data, error } = await supabase.functions.invoke(
      'delete-account'
    );

    if (error) {
      throw error;
    }

    if (!data?.success) {
      throw new Error(
        data?.error || 'Account deletion failed.'
      );
    }

    // Clear this user's local TRAK data
    try {
      await clearUserLocalData(user.id);
    } catch (cleanupError) {
      console.error('Local data cleanup failed:', cleanupError);
    }

    // Sign out and clear the local session
    try {
      await signOut();
    } catch (signOutError) {
      console.error('Sign-out cleanup:', signOutError);

      // Ensure the local Supabase session is cleared
      await supabase.auth.signOut({ scope: 'local' });
    }

    setDeleteConfirmOpen(false);

    showToast(
      'Your account has been permanently deleted.',
      'success'
    );

    navigate('/login', { replace: true });

  } catch (error) {
    console.error('Account deletion failed:', error);

    showToast(
      error instanceof Error
        ? error.message
        : 'Unable to delete your account. Please try again.',
      'info'
    );
  } finally {
    setIsDeleting(false);
  }
};

  const initials = getInitials(profile?.full_name) || 'IH';

  return (
    <div className="space-y-4">
      {/* Top Profile Summary matching reference */}
      <Card className="flex flex-col items-center py-6 text-center">
        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-[var(--ih-primary)] text-2xl font-extrabold text-white shadow-md">
          {initials}
        </div>
        <h1 className="mt-3 text-lg font-extrabold text-[var(--ih-text)]">
          {profile?.full_name || 'Student Account'}
        </h1>
        <p className="text-xs text-[var(--ih-text-secondary)]">
          {profile?.email || user?.email || ''}
        </p>
        {internship?.institution_name ? (
          <Badge variant="primary" className="mt-2">
            {internship.institution_name}
          </Badge>
        ) : (
          <button
            type="button"
            onClick={() => setInternshipOpen(true)}
            className="mt-2 text-xs font-semibold text-[var(--ih-primary)] hover:underline"
          >
            + Add Institution &amp; Internship Info
          </button>
        )}
      </Card>

      {/* Settings List */}
      <Card padded={false} className="divide-y divide-[var(--ih-border)] overflow-hidden">
        <button
          type="button"
          onClick={() => setEditProfileOpen(true)}
          className="flex w-full items-center justify-between px-4 py-3.5 text-left hover:bg-[var(--ih-surface-muted)]"
        >
          <div className="flex items-center gap-3">
            <UserIcon className="h-5 w-5 text-[var(--ih-primary)]" />
            <span className="text-sm font-semibold text-[var(--ih-text)]">
              Edit Profile
            </span>
          </div>
          <ChevronRight className="h-4 w-4 text-[var(--ih-text-muted)]" />
        </button>

        <button
          type="button"
          onClick={() => setInternshipOpen(true)}
          className="flex w-full items-center justify-between px-4 py-3.5 text-left hover:bg-[var(--ih-surface-muted)]"
        >
          <div className="flex items-center gap-3">
            <Briefcase className="h-5 w-5 text-[var(--ih-primary)]" />
            <div>
              <span className="block text-sm font-semibold text-[var(--ih-text)]">
                Edit Internship Info
              </span>
              {!internship && (
                <span className="text-[11px] text-[var(--ih-warning)]">
                  Incomplete — tap to set up
                </span>
              )}
            </div>
          </div>
          <ChevronRight className="h-4 w-4 text-[var(--ih-text-muted)]" />
        </button>

        <Link
          to="/more"
          className="flex w-full items-center justify-between px-4 py-3.5 hover:bg-[var(--ih-surface-muted)]"
        >
          <div className="flex items-center gap-3">
            <LayoutGrid className="h-5 w-5 text-[var(--ih-primary)]" />
            <div>
              <span className="block text-sm font-semibold text-[var(--ih-text)]">
                More Sections
              </span>
              <span className="text-[11px] text-[var(--ih-text-secondary)]">
                Supervisors, Reports, Calendar
              </span>
            </div>
          </div>
          <ChevronRight className="h-4 w-4 text-[var(--ih-text-muted)]" />
        </Link>

        <Link
          to="/notifications"
          className="flex w-full items-center justify-between px-4 py-3.5 hover:bg-[var(--ih-surface-muted)]"
        >
          <div className="flex items-center gap-3">
            <Bell className="h-5 w-5 text-[var(--ih-primary)]" />
            <span className="text-sm font-semibold text-[var(--ih-text)]">
              Notification Settings
            </span>
          </div>
          <ChevronRight className="h-4 w-4 text-[var(--ih-text-muted)]" />
        </Link>

        <button
          type="button"
          onClick={() => void handleToggleAppearance()}
          className="flex w-full items-center justify-between px-4 py-3.5 text-left hover:bg-[var(--ih-surface-muted)]"
        >
          <div className="flex items-center gap-3">
            {theme === 'dark' ? (
              <Moon className="h-5 w-5 text-[var(--ih-primary)]" />
            ) : (
              <Sun className="h-5 w-5 text-[var(--ih-primary)]" />
            )}
            <div>
              <span className="block text-sm font-semibold text-[var(--ih-text)]">
                Appearance
              </span>
              <span className="text-[11px] text-[var(--ih-text-secondary)]">
                {preferences?.theme === 'dark' || theme === 'dark'
                  ? 'Dark Mode'
                  : 'Light Mode'}
              </span>
            </div>
          </div>
          <span className="rounded-full bg-[var(--ih-primary-soft)] px-2.5 py-1 text-xs font-bold text-[var(--ih-primary)]">
            Switch
          </span>
        </button>

        <button
          type="button"
          onClick={() => setBackupOpen(true)}
          className="flex w-full items-center justify-between px-4 py-3.5 text-left hover:bg-[var(--ih-surface-muted)]"
        >
          <div className="flex items-center gap-3">
            <DatabaseBackup className="h-5 w-5 text-[var(--ih-primary)]" />
            <span className="text-sm font-semibold text-[var(--ih-text)]">
              Data Backup &amp; Sync
            </span>
          </div>
          <ChevronRight className="h-4 w-4 text-[var(--ih-text-muted)]" />
        </button>

        <button
          type="button"
          onClick={() => setHelpOpen(true)}
          className="flex w-full items-center justify-between px-4 py-3.5 text-left hover:bg-[var(--ih-surface-muted)]"
        >
          <div className="flex items-center gap-3">
            <HelpCircle className="h-5 w-5 text-[var(--ih-primary)]" />
            <span className="text-sm font-semibold text-[var(--ih-text)]">
              Help &amp; Support
            </span>
          </div>
          <ChevronRight className="h-4 w-4 text-[var(--ih-text-muted)]" />
        </button>

        <button
          type="button"
          onClick={() => setLogoutConfirmOpen(true)}
          className="flex w-full items-center justify-between px-4 py-3.5 text-left text-[var(--ih-danger)] hover:bg-[var(--ih-danger-soft)]/40"
        >
          <div className="flex items-center gap-3">
            <LogOut className="h-5 w-5" />
            <span className="text-sm font-bold">Logout</span>
          </div>
        </button>
        <button
          type="button"
          onClick={() => setDeleteConfirmOpen(true)}
          className="flex w-full items-center px-4 py-3.5 text-left text-[var(--ih-danger)] hover:bg-[var(--ih-danger-soft)]/40"
        >
          <div className="flex items-center gap-3">
            <Trash2 className="h-5 w-5" aria-hidden="true" />
            <span className="text-sm font-bold">Delete Account</span>
          </div>
        </button>
      </Card>

      {/* Edit Profile Modal */}
      <Modal
        open={editProfileOpen}
        onClose={() => setEditProfileOpen(false)}
        title="Edit Profile"
      >
        <form
          onSubmit={handleSubmit(handleSaveProfile)}
          className="space-y-4"
          noValidate
        >
          <Input
            label="Full Name"
            error={errors.full_name?.message}
            {...register('full_name')}
          />
          <Input
            label="Phone Number (optional)"
            type="tel"
            error={errors.phone?.message}
            {...register('phone')}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button
              variant="outline"
              onClick={() => setEditProfileOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" loading={isSubmitting}>
              Save Profile
            </Button>
          </div>
        </form>
      </Modal>

      <InternshipInfoModal
        open={internshipOpen}
        onClose={() => setInternshipOpen(false)}
        initialValue={internship}
      />

      <BackupModal open={backupOpen} onClose={() => setBackupOpen(false)} />

      <Modal
        open={helpOpen}
        onClose={() => setHelpOpen(false)}
        title="Help & Support"
      >
        <div className="space-y-3 text-xs leading-relaxed text-[var(--ih-text-secondary)]">
          <p>
            <strong className="text-[var(--ih-text)]">Offline Usage:</strong>{' '}
            Logbook entries, attendance marks, tasks, supervisors, and saved
            report drafts work offline and synchronize automatically once
            connectivity returns.
          </p>
        </div>
      </Modal>

     <ConfirmDialog
  open={deleteConfirmOpen}
  title="Delete Account"
  description="Deleting your account will permanently remove your profile and internship data. This action is irreversible and cannot be undone."
  confirmLabel={isDeleting ? "Deleting..." : "Delete Account"}
  loading={isDeleting}
  onClose={() => {
    if (!isDeleting) {
      setDeleteConfirmOpen(false);
    }
  }}
  onConfirm={handleDeleteAccount}
/>
      <ConfirmDialog
        open={logoutConfirmOpen}
        title="Sign Out"
        description="Sign out of TRAK on this device? Locally queued changes should be synced before logging out."
        confirmLabel="Logout"
        onClose={() => setLogoutConfirmOpen(false)}
        onConfirm={async () => {
          await signOut();
          setLogoutConfirmOpen(false);
          navigate('/login', { replace: true });
        }}
      />
    </div>
  );
}



