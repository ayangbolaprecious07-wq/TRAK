import { ArrowRight } from 'lucide-react';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '@/features/auth/AuthContext';

export function WelcomePage() {
  const { user, loading } = useAuth();

  if (!loading && user) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div className="relative isolate flex min-h-dvh flex-col items-center overflow-hidden bg-white px-6 py-8 text-center">
      {/* Soft blue corner accents */}
    
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-36 -top-40 -z-10 h-80 w-80 rounded-full border-[26px] border-[#dceaff] bg-[#a9ccff]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-44 -right-36 -z-10 h-80 w-80 rounded-full border-[26px] border-[#dceaff] bg-[#a9ccff]"
      />

      <header className="mt-16 flex items-center justify-center gap-3">
        <img
          src="/icons/ihub_icon_512.png"
          alt=""
          aria-hidden="true"
          className="h-18 w-18 object-contain"
        />
        <span className="h-12 w-px bg-[#152c68]/30" />
        <span className="text-2xl font-extrabold tracking-tight text-[#10285f]">
          Interns<span className="text-[#0758e9]">HQ</span>
        </span>
      </header>

      <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center">
        <h1 className="text-5xl font-extrabold leading-[1.08] tracking-tight text-[#10285f]">
          Welcome to
          <span className="mt-1 block text-[#0758e9]">InternsHQ</span>
        </h1>

        <p className="mt-6 text-xl font-semibold leading-snug text-[#405987]">
          Your Industrial Experience,
          <br />
          Organised.
        </p>

        <div className="my-7 h-2 w-20 rounded-full bg-[#0758e9]" />

        <p className="max-w-sm text-base leading-relaxed text-[#52678f]">
          Track logbooks, attendance, tasks, and reports in one organized
          workspace.
        </p>
        <img
  src="/onboarding-illustration.png"
  alt="A student reviewing a task list at a desk"
  className="mt-6 h-56 w-full max-w-[340px] object-contain mix-blend-multiply"
/>
      </main>

      <footer className="mb-8 w-full max-w-md space-y-3">
        <Link
          to="/signup"
          className="flex min-h-16 w-full items-center justify-center gap-3 rounded-full bg-[#0758e9] px-6 text-lg font-bold text-white shadow-md transition hover:bg-[#064aca] focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-[#7eafff]"
        >
          Get Started
          <ArrowRight className="h-5 w-5" aria-hidden="true" />
        </Link>

        <Link
          to="/login"
          className="flex min-h-16 w-full items-center justify-center rounded-full border-2 border-[#0758e9] bg-white px-6 text-lg font-bold text-[#0758e9] transition hover:bg-[#f2f7ff] focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-[#7eafff]"
        >
          Login
        </Link>
      </footer>
    </div>
  );
}