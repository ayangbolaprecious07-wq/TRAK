import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Lock } from 'lucide-react';
import type { z } from 'zod';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useToast } from '@/components/ui/Toast';
import { getSupabaseClient, isSupabaseConfigured } from '@/lib/supabase';
import { resetPasswordSchema } from '@/utils/validation';

type ResetValues = z.infer<typeof resetPasswordSchema>;

export function ResetPasswordPage() {
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: '', confirm_password: '' },
  });

  const onSubmit = async (values: ResetValues) => {
    setErrorMsg(null);
    if (!isSupabaseConfigured) {
      setErrorMsg('Supabase is not configured.');
      return;
    }

    try {
      const supabase = getSupabaseClient();
      const { error } = await supabase.auth.updateUser({
        password: values.password,
      });
      if (error) throw error;
      showToast('Password updated successfully.', 'success');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Unable to update password. Request a fresh recovery link.'
      );
    }
  };

  return (
    <div className="min-h-dvh bg-[var(--ih-bg)] px-4 py-10">
      <div className="mx-auto max-w-md ih-card p-6">
        <h1 className="text-xl font-extrabold text-[var(--ih-text)]">
          Set New Password
        </h1>
        <p className="mt-1 text-sm text-[var(--ih-text-secondary)]">
          Choose a strong new password for your InternHub account.
        </p>

        {errorMsg && (
          <div
            role="alert"
            className="mt-4 rounded-2xl border border-rose-500/30 bg-[var(--ih-danger-soft)] px-4 py-3 text-xs font-medium text-[var(--ih-danger)]"
          >
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4" noValidate>
          <Input
            label="New Password"
            type="password"
            autoComplete="new-password"
            leftIcon={<Lock className="h-4 w-4" />}
            error={errors.password?.message}
            {...register('password')}
          />
          <Input
            label="Confirm New Password"
            type="password"
            autoComplete="new-password"
            leftIcon={<Lock className="h-4 w-4" />}
            error={errors.confirm_password?.message}
            {...register('confirm_password')}
          />
          <Button type="submit" fullWidth loading={isSubmitting}>
            Update Password
          </Button>
        </form>

        <div className="mt-4 text-center">
          <Link
            to="/login"
            className="text-xs font-semibold text-[var(--ih-primary)] hover:underline"
          >
            Back to Login
          </Link>
        </div>
      </div>
    </div>
  );
}