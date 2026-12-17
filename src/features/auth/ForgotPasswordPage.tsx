import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, Mail } from 'lucide-react';
import type { z } from 'zod';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { getSupabaseClient, isSupabaseConfigured } from '@/lib/supabase';
import { forgotPasswordSchema } from '@/utils/validation';

type ForgotValues = z.infer<typeof forgotPasswordSchema>;

export function ForgotPasswordPage() {
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  });

  const onSubmit = async (values: ForgotValues) => {
    setErrorMsg(null);
    if (!isSupabaseConfigured) {
      setErrorMsg('Supabase is not configured.');
      return;
    }

    try {
      const supabase = getSupabaseClient();
      const { error } = await supabase.auth.resetPasswordForEmail(values.email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (error) throw error;
      setSubmitted(true);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Could not send reset link.'
      );
    }
  };

  return (
    <div className="min-h-dvh bg-[var(--ih-bg)] px-4 py-10">
      <div className="mx-auto max-w-md">
        <Link
          to="/login"
          className="mb-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--ih-primary)] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Login
        </Link>

        <div className="ih-card p-6">
          <h1 className="text-xl font-extrabold text-[var(--ih-text)]">
            Forgot Password
          </h1>
          <p className="mt-1 text-sm text-[var(--ih-text-secondary)]">
            Enter your account email address to receive a password reset link.
          </p>

          {errorMsg && (
            <div
              role="alert"
              className="mt-4 rounded-2xl border border-rose-500/30 bg-[var(--ih-danger-soft)] px-4 py-3 text-xs font-medium text-[var(--ih-danger)]"
            >
              {errorMsg}
            </div>
          )}

          {submitted ? (
            <div className="mt-5 space-y-4">
              <div className="rounded-2xl border border-emerald-500/30 bg-[var(--ih-success-soft)] px-4 py-3 text-sm text-[var(--ih-success)]">
                If an account matches that email, a password reset link has been
                dispatched. Check your inbox and follow the link.
              </div>
              <Link to="/login" className="block">
                <Button fullWidth>Return to Login</Button>
              </Link>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit(onSubmit)}
              className="mt-5 space-y-4"
              noValidate
            >
              <Input
                label="Email Address"
                type="email"
                autoComplete="email"
                leftIcon={<Mail className="h-4 w-4" />}
                error={errors.email?.message}
                {...register('email')}
              />
              <Button type="submit" fullWidth loading={isSubmitting}>
                Send Reset Link
              </Button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}