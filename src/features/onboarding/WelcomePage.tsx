import { ArrowRight } from 'lucide-react';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '@/features/auth/AuthContext';

export function WelcomePage() {
  const { user, loading } = useAuth();

  if (!loading && user) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div className="relative isolate flex min-h-dvh flex-col items-center justify-center overflow-hidden bg-[#fcfdff] px-5 py-3 text-center">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-36 -top-40 z-0 h-80 w-80 rounded-full border-[26px] border-[#dceaff]/70 bg-[#a9ccff]/60 blur-sm"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-44 -right-36 z-0 h-80 w-80 rounded-full border-[26px] border-[#dceaff]/70 bg-[#a9ccff]/60 blur-sm"
      />

      <header className="relative z-10 flex w-full justify-center pt-1">
        <img
          src="/icons/trak-mark.png"
          alt="TRAK logo"
          className="h-16 w-28 object-contain"
        />
      </header>

      <main className="relative z-10 mx-auto flex min-h-0 w-full max-w-md flex-col items-center justify-start pt-1">
        <h1 className="text-4xl font-extrabold leading-tight tracking-tight text-[#10285f]">
          Welcome to
          <span className="block text-[#163F9E]">TRAK</span>
        </h1>

        <p className="mt-3 text-base font-semibold leading-snug text-[#405987]">
          Your Industrial Experience,
          <br />
          Organised.
        </p>

        <div className="my-4 h-1.5 w-16 rounded-full bg-[#163F9E]" />

        <p className="max-w-sm text-sm leading-relaxed text-[#52678f]">
          Track logbooks, attendance, tasks, and reports in one organized workspace.
        </p>

        <img
          src="/onboarding-illustration.png"
          alt="A student reviewing a task list at a desk"
          className="mt-3 h-[min(26dvh,176px)] w-full max-w-[300px] object-contain mix-blend-multiply"
        />
      </main>

      <footer className="relative z-10 mb-2 mt-3 w-full max-w-md space-y-2">
        <Link
          to="/signup"
          className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[#163F9E] px-5 text-base font-bold text-white shadow-md transition hover:bg-[#113280] focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-[#849edb]"
        >
          Get Started
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>

        <Link
          to="/login"
          className="flex min-h-12 w-full items-center justify-center rounded-full border-2 border-[#163F9E] bg-white/90 px-5 text-base font-bold text-[#163F9E] transition hover:bg-[#f2f7ff] focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-[#849edb]"
        >
          Login
        </Link>
      </footer>
    </div>
  );
}






