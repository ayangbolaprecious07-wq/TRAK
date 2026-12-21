import { useEffect, useState } from 'react';
import {
  BookOpen,
  Calendar,
  CalendarCheck2,
  CheckCircle2,
  CheckSquare,
  ChevronRight,
  Circle,
  FileText,
  Sparkles,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { useToast } from '@/components/ui/Toast';
import { useAuth } from '@/features/auth/AuthContext';
import { InternshipInfoModal } from '@/features/profile/InternshipInfoModal';
import { db } from '@/lib/dexie';
import { toggleTaskCompleted } from '@/services/dataService';
import { evaluateAppNotifications } from '@/services/notificationService';
import {
  calculateInternshipProgress,
  formatDisplayDate,
  getGreetingForHour,
  toLocalDateString,
} from '@/utils/internship';

export function DashboardPage() {
  const { user, profile, preferences } = useAuth();
  const { showToast } = useToast();
  const [internshipModalOpen, setInternshipModalOpen] = useState(false);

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

  const logbookEntries = useLiveQuery(
    async () => {
      if (!user) return [];
      return db.logbook_entries.where('user_id').equals(user.id).toArray();
    },
    [user?.id],
    []
  );

  const attendanceRecords = useLiveQuery(
    async () => {
      if (!user) return [];
      return db.attendance_records.where('user_id').equals(user.id).toArray();
    },
    [user?.id],
    []
  );

  const tasks = useLiveQuery(
    async () => {
      if (!user) return [];
      return db.tasks.where('user_id').equals(user.id).toArray();
    },
    [user?.id],
    []
  );

  const reports = useLiveQuery(
    async () => {
      if (!user) return [];
      return db.reports.where('user_id').equals(user.id).toArray();
    },
    [user?.id],
    []
  );

  useEffect(() => {
    if (!user) return;
    void evaluateAppNotifications({
      userId: user.id,
      tasks,
      attendance: attendanceRecords,
      internship,
      preferences,
    });
  }, [user, tasks, attendanceRecords, internship, preferences]);

  const [today, setToday] = useState(toLocalDateString);
  useEffect(() => {
    const timer = window.setInterval(() => setToday(toLocalDateString()), 60_000);
    return () => window.clearInterval(timer);
  }, []);
  const progress = calculateInternshipProgress(internship, new Date(`${today}T12:00:00`));
  const attendedDays = attendanceRecords.filter(record => record.status === 'present').length;
  const pendingTasksCount = tasks.filter((t) => !t.completed).length;
  const readyReportsCount = reports.filter((r) => r.status === 'ready').length;

  const todayLogbookEntry = logbookEntries.find((e) => e.entry_date === today);
  const todayTasks = tasks.filter((t) => t.due_date === today);

  const firstName = profile?.full_name?.trim().split(/\s+/)[0] ?? '';
  const greetingPrefix = getGreetingForHour();
  const greetingText = firstName
    ? `${greetingPrefix}, ${firstName}`
    : `${greetingPrefix}`;

  const handleToggleTask = async (taskId: string) => {
    if (!user) return;
    await toggleTaskCompleted(user.id, taskId);
    showToast('Task status updated.', 'success');
  };

  return (
    <div className="space-y-5">
      {/* Personalized or neutral greeting */}
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-[var(--ih-text)]">
          {greetingText}
        </h1>
        <p className="mt-0.5 text-sm text-[var(--ih-text-secondary)]">
          {internship?.company_name
            ? `${internship.company_name} • ${internship.location}`
            : 'Your internship overview is updated automatically from your saved records.'}
        </p>
      </div>

      {/* Internship Progress Hero Card */}
      <Card hero className="relative overflow-hidden">
        {progress.hasValidDates && internship ? (
          <div className="space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-white/80">
                  Internship Progress
                </p>
                <p className="mt-1 text-4xl font-extrabold tracking-tight">
                  {progress.percentage}%
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInternshipModalOpen(true)}
                className="rounded-xl bg-white/15 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/25"
              >
                Edit Info
              </button>
            </div>

            <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/20">
              <div
                className="h-full rounded-full bg-white transition-all duration-500"
                style={{ width: `${progress.percentage}%` }}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-white/90">
              <span>
                {progress.daysCompleted} working days elapsed • {progress.daysRemaining}{' '}
                days remaining
              </span>
              <span className="inline-flex items-center gap-1 font-medium">
                <Calendar className="h-3.5 w-3.5" />
                {formatDisplayDate(internship.start_date)} –{' '}
                {formatDisplayDate(internship.end_date)}
              </span>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-white/80">
                Internship Setup Required
              </p>
              <h2 className="mt-1 text-lg font-bold">
                Complete your internship details
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-white/85">
                Add your institution, course, organization, location, and
                internship dates to track real progress and unlock structured
                reports.
              </p>
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setInternshipModalOpen(true)}
            >
              Add Internship Info
            </Button>
          </div>
        )}
      </Card>

      {/* 4 Quick Statistics Cards (calculated strictly from real records) */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Link to="/logbook" className="block">
          <Card className="h-full transition-transform hover:-translate-y-0.5">
            <div className="flex items-center gap-2 text-[var(--ih-primary)]">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--ih-primary-soft)]">
                <BookOpen className="h-4 w-4" />
              </span>
              <span className="text-sm font-bold text-[var(--ih-text)]">
                Logbook
              </span>
            </div>
            <p className="mt-3 text-xs font-medium text-[var(--ih-text-secondary)]">
              {logbookEntries.length}{' '}
              {logbookEntries.length === 1 ? 'entry' : 'entries'}
            </p>
          </Card>
        </Link>

        <Link to="/logbook" className="block">
          <Card className="h-full transition-transform hover:-translate-y-0.5">
            <div className="flex items-center gap-2 text-[var(--ih-primary)]">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--ih-primary-soft)]">
                <CalendarCheck2 className="h-4 w-4" />
              </span>
              <span className="text-sm font-bold text-[var(--ih-text)]">
                Attendance
              </span>
            </div>
            <p className="mt-3 text-xs font-medium text-[var(--ih-text-secondary)]">
              {attendedDays > 0
                ? `${attendedDays} days`
                : 'No records yet'}
            </p>
          </Card>
        </Link>

        <Link to="/tasks" className="block">
          <Card className="h-full transition-transform hover:-translate-y-0.5">
            <div className="flex items-center gap-2 text-[var(--ih-primary)]">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--ih-primary-soft)]">
                <CheckSquare className="h-4 w-4" />
              </span>
              <span className="text-sm font-bold text-[var(--ih-text)]">
                Tasks
              </span>
            </div>
            <p className="mt-3 text-xs font-medium text-[var(--ih-text-secondary)]">
              {pendingTasksCount} pending
            </p>
          </Card>
        </Link>

        <Link to="/reports" className="block">
          <Card className="h-full transition-transform hover:-translate-y-0.5">
            <div className="flex items-center gap-2 text-[var(--ih-primary)]">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--ih-primary-soft)]">
                <FileText className="h-4 w-4" />
              </span>
              <span className="text-sm font-bold text-[var(--ih-text)]">
                Reports
              </span>
            </div>
            <p className="mt-3 text-xs font-medium text-[var(--ih-text-secondary)]">
              {reports.length === 0
                ? '0 reports'
                : `${readyReportsCount} ready / ${reports.length} total`}
            </p>
          </Card>
        </Link>
      </div>

      {/* Quick shortcut bar for Calendar & Gemini AI Studio */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Link to="/calendar" className="block">
          <Card className="flex items-center justify-between gap-3 py-3.5 hover:border-[var(--ih-primary)]">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--ih-primary-soft)] text-[var(--ih-primary)]">
                <Calendar className="h-4 w-4" />
              </span>
              <div>
                <p className="text-sm font-bold text-[var(--ih-text)]">
                  Internship Calendar
                </p>
                <p className="text-xs text-[var(--ih-text-secondary)]">
                  View entries, attendance &amp; deadlines by date
                </p>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 text-[var(--ih-text-muted)]" />
          </Card>
        </Link>

        <Link to="/ai-assistant" className="block">
          <Card className="flex items-center justify-between gap-3 py-3.5 hover:border-[var(--ih-primary)]">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--ih-primary-soft)] text-[var(--ih-primary)]">
                <Sparkles className="h-4 w-4" />
              </span>
              <div>
                <p className="text-sm font-bold text-[var(--ih-text)]">
                  Gemini AI Writing Studio
                </p>
                <p className="text-xs text-[var(--ih-text-secondary)]">
                  Polish grammar or ask technical questions
                </p>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 text-[var(--ih-text-muted)]" />
          </Card>
        </Link>
      </div>

      {/* Today's Activities */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-[var(--ih-text)]">
            Today&apos;s Activities
          </h2>
          <Link
            to="/tasks"
            className="text-xs font-semibold text-[var(--ih-primary)] hover:underline"
          >
            View all →
          </Link>
        </div>

        {!todayLogbookEntry && todayTasks.length === 0 ? (
          <EmptyState
            icon={<BookOpen className="h-5 w-5" />}
            title="Nothing logged for today yet"
            description="Record today's logbook activity or create a task with today's deadline."
            action={
              <div className="flex flex-wrap justify-center gap-2">
                <Link to="/logbook">
                  <Button size="sm">Open Logbook</Button>
                </Link>
                <Link to="/tasks">
                  <Button size="sm" variant="outline">
                    Add Task
                  </Button>
                </Link>
              </div>
            }
          />
        ) : (
          <div className="space-y-2.5">
            {todayLogbookEntry && (
              <Link to="/logbook" className="block">
                <Card className="flex items-center justify-between gap-3 py-3.5">
                  <div className="flex items-center gap-3">
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-[var(--ih-primary)]" />
                    <div>
                      <p className="text-sm font-semibold text-[var(--ih-text)]">
                        {todayLogbookEntry.title}
                      </p>
                      <p className="text-xs text-[var(--ih-text-secondary)]">
                        Logbook entry
                        {todayLogbookEntry.hours_spent
                          ? ` • ${todayLogbookEntry.hours_spent} hrs`
                          : ''}
                      </p>
                    </div>
                  </div>
                  <Badge variant="primary">Logged</Badge>
                </Card>
              </Link>
            )}

            {todayTasks.map((task) => (
              <Card
                key={task.id}
                className="flex items-center justify-between gap-3 py-3.5"
              >
                <button
                  type="button"
                  onClick={() => void handleToggleTask(task.id)}
                  className="flex flex-1 items-center gap-3 text-left"
                >
                  {task.completed ? (
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-[var(--ih-primary)]" />
                  ) : (
                    <Circle className="h-5 w-5 shrink-0 text-[var(--ih-text-muted)]" />
                  )}
                  <div>
                    <p
                      className={`text-sm font-semibold ${
                        task.completed
                          ? 'line-through text-[var(--ih-text-muted)]'
                          : 'text-[var(--ih-text)]'
                      }`}
                    >
                      {task.title}
                    </p>
                    <p className="text-xs text-[var(--ih-text-secondary)]">
                      {task.due_time ? `Due ${task.due_time}` : 'Due today'}
                    </p>
                  </div>
                </button>
                <Badge
                  variant={
                    task.completed
                      ? 'success'
                      : task.priority === 'high'
                        ? 'danger'
                        : task.priority === 'medium'
                          ? 'warning'
                          : 'primary'
                  }
                >
                  {task.completed
                    ? 'Done'
                    : task.priority.charAt(0).toUpperCase() +
                      task.priority.slice(1)}
                </Badge>
              </Card>
            ))}
          </div>
        )}
      </section>

      <InternshipInfoModal
        open={internshipModalOpen}
        onClose={() => setInternshipModalOpen(false)}
        initialValue={internship}
      />
    </div>
  );
}


