import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { Link, Navigate } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/features/auth/AuthContext';

export function WelcomePage() {
  const { user, loading } = useAuth();

  if (!loading && user) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div className="flex min-h-dvh flex-col items-center justify-between bg-[var(--ih-bg)] px-6 py-10">
      <div className="flex w-full max-w-md flex-1 flex-col items-center justify-center text-center">
       <img
  src="/icons/ihub_icon_512.png"
  alt=""
  aria-hidden="true"
  className="mb-5 h-16 w-16 rounded-2xl object-cover shadow-lg"
/>

        <h1 className="text-3xl font-extrabold tracking-tight text-[var(--ih-text)]">
          InternHub
        </h1>
        <p className="mt-2 max-w-xs text-sm leading-relaxed text-[var(--ih-text-secondary)]">
          Your Complete Internship Companion. Track logbooks, attendance, tasks,
          and reports in one organized workspace.
        </p>

        {/* Branded onboarding illustration */}
        <div className="my-8 flex w-full max-w-xs items-center justify-center">
          <div className="relative flex h-56 w-56 items-center justify-center rounded-full bg-[var(--ih-primary-soft)]">
            <svg
              viewBox="0 0 220 220"
              className="h-52 w-52"
              aria-hidden="true"
            >
              <rect
                x="34"
                y="42"
                width="152"
                height="108"
                rx="16"
                fill="#FFFFFF"
                stroke="#DCE6FF"
                strokeWidth="3"
              />
              <rect x="50" y="58" width="66" height="10" rx="5" fill="#163F9E" />
              <rect x="50" y="76" width="118" height="8" rx="4" fill="#DCE6FF" />
              <rect x="50" y="92" width="96" height="8" rx="4" fill="#DCE6FF" />
              <rect x="50" y="112" width="54" height="22" rx="8" fill="#EEF3FF" />
              <circle cx="152" cy="122" r="22" fill="#163F9E" />
              <path
                d="M143 122l6 6 12-12"
                stroke="#FFFFFF"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
              <rect x="58" y="158" width="104" height="18" rx="9" fill="#163F9E" />
            </svg>
          </div>
        </div>

        <div className="mb-6 flex flex-wrap items-center justify-center gap-3 text-xs font-medium text-[var(--ih-text-secondary)]">
          <span className="inline-flex items-center gap-1">
            <CheckCircle2 className="h-3.5 w-3.5 text-[var(--ih-primary)]" />
            Offline-Ready
          </span>
          <span className="inline-flex items-center gap-1">
            <CheckCircle2 className="h-3.5 w-3.5 text-[var(--ih-primary)]" />
            PDF Reports
          </span>
          <span className="inline-flex items-center gap-1">
            <CheckCircle2 className="h-3.5 w-3.5 text-[var(--ih-primary)]" />
            Gemini AI
          </span>
        </div>

        <div className="w-full space-y-3">
          <Link to="/signup" className="block">
            <Button
              fullWidth
              size="lg"
              rightIcon={<ArrowRight className="h-4 w-4" />}
            >
              Get Started
            </Button>
          </Link>
          <Link to="/login" className="block">
            <Button variant="outline" fullWidth size="lg">
              Login
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}