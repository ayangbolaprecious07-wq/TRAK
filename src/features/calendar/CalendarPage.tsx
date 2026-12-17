import { useMemo, useState } from 'react';
import {
  BookOpen,
  Calendar as CalendarIcon,
  CalendarCheck2,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Link } from 'react-router-dom';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { useAuth } from '@/features/auth/AuthContext';
import { db } from '@/lib/dexie';
import {
  formatDisplayDate,
  getMonthCalendarCells,
  toLocalDateString,
} from '@/utils/internship';

export function CalendarPage() {
  const { user } = useAuth();
  const now = new Date();
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());
  const [selectedDate, setSelectedDate] = useState<string>(() =>
    toLocalDateString()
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

  const logbookDates = useMemo(
    () => new Set(logbookEntries.map((e) => e.entry_date)),
    [logbookEntries]
  );
  const attendanceDates = useMemo(
    () => new Set(attendanceRecords.map((a) => a.attendance_date)),
    [attendanceRecords]
  );
  const taskDates = useMemo(
    () =>
      new Set(
        tasks.map((t) => t.due_date).filter((d): d is string => Boolean(d))
      ),
    [tasks]
  );

  const cells = useMemo(
    () => getMonthCalendarCells(viewYear, viewMonth),
    [viewYear, viewMonth]
  );

  const monthLabel = new Date(viewYear, viewMonth, 1).toLocaleDateString(
    'en-US',
    { month: 'long', year: 'numeric' }
  );

  const selectedLogbook = logbookEntries.filter(
    (e) => e.entry_date === selectedDate
  );
  const selectedAttendance = attendanceRecords.find(
    (a) => a.attendance_date === selectedDate
  );
  const selectedTasks = tasks.filter((t) => t.due_date === selectedDate);

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  return (
    <div className="space-y-4">
      <Card className="space-y-4">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={handlePrevMonth}
            aria-label="Previous month"
            className="flex h-9 w-9 items-center justify-center rounded-xl hover:bg-[var(--ih-surface-muted)]"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <h2 className="text-sm font-bold text-[var(--ih-text)]">
            {monthLabel}
          </h2>
          <button
            type="button"
            onClick={handleNextMonth}
            aria-label="Next month"
            className="flex h-9 w-9 items-center justify-center rounded-xl hover:bg-[var(--ih-surface-muted)]"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>

        <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-[var(--ih-text-muted)]">
          {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
            <div key={d} className="py-1">
              {d}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1.5">
          {cells.map((cell, idx) => {
            if (!cell.date || !cell.dayNumber) {
              return <div key={`blank-${idx}`} className="h-11" />;
            }

            const isSelected = cell.date === selectedDate;
            const hasLog = logbookDates.has(cell.date);
            const hasAtt = attendanceDates.has(cell.date);
            const hasTask = taskDates.has(cell.date);

            return (
              <button
                key={cell.date}
                type="button"
                onClick={() => setSelectedDate(cell.date!)}
                className={`flex h-11 flex-col items-center justify-center rounded-2xl text-xs transition-colors ${
                  isSelected
                    ? 'bg-[var(--ih-primary)] font-bold text-white shadow-sm'
                    : 'text-[var(--ih-text)] hover:bg-[var(--ih-surface-muted)]'
                }`}
              >
                <span>{cell.dayNumber}</span>
                <span className="mt-0.5 flex h-1.5 items-center gap-0.5">
                  {hasLog && (
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        isSelected ? 'bg-white' : 'bg-[var(--ih-primary)]'
                      }`}
                    />
                  )}
                  {hasAtt && (
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        isSelected ? 'bg-emerald-200' : 'bg-[var(--ih-success)]'
                      }`}
                    />
                  )}
                  {hasTask && (
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        isSelected ? 'bg-amber-200' : 'bg-[var(--ih-warning)]'
                      }`}
                    />
                  )}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-center gap-5 border-t border-[var(--ih-border)] pt-3 text-[11px] text-[var(--ih-text-secondary)]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[var(--ih-primary)]" />
            Logbook
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[var(--ih-success)]" />
            Attendance
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[var(--ih-warning)]" />
            Tasks
          </span>
        </div>
      </Card>

      {/* Selected Date Details */}
      <section className="space-y-2.5">
        <h2 className="text-sm font-bold text-[var(--ih-text)]">
          Records for {formatDisplayDate(selectedDate)}
        </h2>

        {selectedLogbook.length === 0 &&
        !selectedAttendance &&
        selectedTasks.length === 0 ? (
          <EmptyState
            icon={<CalendarIcon className="h-5 w-5" />}
            title="No records on this date"
            description="No logbook entries, attendance marks, or task deadlines were saved for the selected day."
          />
        ) : (
          <div className="space-y-2.5">
            {selectedAttendance && (
              <Link to="/attendance" className="block">
                <Card className="flex items-center justify-between py-3">
                  <div className="flex items-center gap-2.5">
                    <CalendarCheck2 className="h-4 w-4 text-[var(--ih-success)]" />
                    <span className="text-sm font-semibold">Attendance</span>
                  </div>
                  <Badge
                    variant={
                      selectedAttendance.status === 'present'
                        ? 'primary'
                        : selectedAttendance.status === 'absent'
                          ? 'danger'
                          : 'warning'
                    }
                  >
                    {selectedAttendance.status.toUpperCase()}
                  </Badge>
                </Card>
              </Link>
            )}

            {selectedLogbook.map((entry) => (
              <Link key={entry.id} to="/logbook" className="block">
                <Card className="space-y-1 py-3">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[var(--ih-primary)]">
                    <BookOpen className="h-4 w-4" />
                    <span>Logbook Entry (Week {entry.week_number})</span>
                  </div>
                  <p className="text-sm font-bold text-[var(--ih-text)]">
                    {entry.title}
                  </p>
                  <p className="line-clamp-2 text-xs text-[var(--ih-text-secondary)]">
                    {entry.description}
                  </p>
                </Card>
              </Link>
            ))}

            {selectedTasks.map((task) => (
              <Link key={task.id} to="/tasks" className="block">
                <Card className="flex items-center justify-between py-3">
                  <div className="flex items-center gap-2.5">
                    <CheckSquare className="h-4 w-4 text-[var(--ih-warning)]" />
                    <div>
                      <p className="text-sm font-semibold text-[var(--ih-text)]">
                        {task.title}
                      </p>
                      {task.due_time && (
                        <p className="text-xs text-[var(--ih-text-secondary)]">
                          Due at {task.due_time}
                        </p>
                      )}
                    </div>
                  </div>
                  <Badge variant={task.completed ? 'success' : 'warning'}>
                    {task.completed ? 'Done' : task.priority}
                  </Badge>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}