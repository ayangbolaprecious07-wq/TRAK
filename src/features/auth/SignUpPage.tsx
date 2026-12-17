import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, Eye, EyeOff, Lock, Mail, User } from 'lucide-react';
import type { z } from 'zod';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useToast } from '@/components/ui/Toast';
import { signUpSchema } from '@/utils/validation';
import { useAuth } from './AuthContext';

type SignUpValues = z.infer<typeof signUpSchema>;

export function SignUpPage() {
  const { user, signUp, signInWithGoogle, googleEnabled, isConfigured } =
    useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignUpValues>({
    resolver: zodResolver(signUpSchema),
    defaultValues: {
      full_name: '',
      email: '',
      password: '',
      confirm_password: '',
    },
  });

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  const onSubmit = async (values: SignUpValues) => {
    setFormError(null);
    if (!isConfigured) {
      setFormError(
        'Supabase environment variables are missing. Configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.'
      );
      return;
    }

    try {
      const result = await signUp({
        fullName: values.full_name,
        email: values.email,
        password: values.password,
      });

      if (result.requiresEmailVerification) {
        showToast(
          'Account created! Check your email inbox to confirm your address before logging in.',
          'success'
        );
        navigate('/login');
      } else {
        showToast('Welcome to InternHub!', 'success');
        navigate('/dashboard');
      }
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Unable to create account.'
      );
    }
  };

  const handleGoogleSignUp = async () => {
    setFormError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Google Sign-In is unavailable.'
      );
    }
  };

  return (
    <div className="min-h-dvh bg-[var(--ih-bg)]">
      {/* Royal-blue top header matching reference */}
      <div className="bg-[var(--ih-primary)] px-6 pb-12 pt-8 text-white">
        <div className="mx-auto max-w-md">
          <Link
            to="/"
            aria-label="Back to welcome screen"
            className="mb-5 inline-flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 text-white hover:bg-white/25"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <div className="flex items-center gap-2 text-sm font-semibold text-white/90">
            <img
  src="/icons/ihub_icon_512.png"
  alt=""
  aria-hidden="true"
  className="h-7 w-7 rounded-lg object-cover"
/>
            <span>InternHub</span>
          </div>
          <h1 className="mt-3 text-2xl font-extrabold">Create Account</h1>
          <p className="mt-1 text-sm text-white/80">
            Create your student account to start tracking your internship.
          </p>
        </div>
      </div>

      <div className="mx-auto -mt-6 max-w-md px-4 pb-10">
        <div className="ih-card p-6">
          {formError && (
            <div
              role="alert"
              className="mb-4 rounded-2xl border border-rose-500/30 bg-[var(--ih-danger-soft)] px-4 py-3 text-xs font-medium text-[var(--ih-danger)]"
            >
              {formError}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <Input
              label="Full Name"
              autoComplete="name"
              leftIcon={<User className="h-4 w-4" />}
              error={errors.full_name?.message}
              {...register('full_name')}
            />

            <Input
              label="Email Address"
              type="email"
              autoComplete="email"
              leftIcon={<Mail className="h-4 w-4" />}
              error={errors.email?.message}
              {...register('email')}
            />

            <Input
              label="Password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              hint="At least 8 characters including letters and numbers"
              leftIcon={<Lock className="h-4 w-4" />}
              rightElement={
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="text-[var(--ih-text-muted)] hover:text-[var(--ih-text)]"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              }
              error={errors.password?.message}
              {...register('password')}
            />

            <Input
              label="Confirm Password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              leftIcon={<Lock className="h-4 w-4" />}
              error={errors.confirm_password?.message}
              {...register('confirm_password')}
            />

            <Button type="submit" fullWidth size="lg" loading={isSubmitting}>
              Sign Up
            </Button>
          </form>

          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-[var(--ih-border)]" />
            <span className="text-xs font-medium text-[var(--ih-text-muted)]">
              or
            </span>
            <div className="h-px flex-1 bg-[var(--ih-border)]" />
          </div>

          <Button
            variant="outline"
            fullWidth
            onClick={handleGoogleSignUp}
            title={
              googleEnabled
                ? 'Continue with Google'
                : 'Requires Google OAuth configuration in Supabase'
            }
          >
            Continue with Google
          </Button>
          {!googleEnabled && (
            <p className="mt-2 text-center text-[11px] text-[var(--ih-text-muted)]">
              Google OAuth is disabled until configured in Supabase Auth.
            </p>
          )}

          <p className="mt-6 text-center text-xs text-[var(--ih-text-secondary)]">
            Already have an account?{' '}
            <Link
              to="/login"
              className="font-bold text-[var(--ih-primary)] hover:underline"
            >
              Login
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}