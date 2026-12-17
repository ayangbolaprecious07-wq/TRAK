import { useMemo, useState } from 'react';
import {
  CalendarCheck2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Trash2,
  XCircle,
} from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { useAuth } from '@/features/auth/AuthContext';
import { db } from '@/lib/dexie';
import {
  deleteAttendanceRecord,
  saveAttendanceRecord,
} from '@/services/dataService';
import type { AttendanceRecord, AttendanceStatus } from '@/types/database';
import {
  calculateAttendanceStats,
  formatDisplayDate,
  getMonthCalendarCells,
  isWeekendDate,
  toLocalDateString,
} from '@/utils/internship';

export function AttendancePage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const records = useLiveQuery(
    async () => {
      if (!user) return [];
      const rows = await db.attendance_records
        .where('user_id')
        .equals(user.id)
        .toArray();
      return rows.sort((a, b) =>
        b.attendance_date.localeCompare(a.attendance_date)
      );
    },
    [user?.id],
    []
  );

  const now = new Date();
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState(() => toLocalDateString());
  const [selectedStatus, setSelectedStatus] =
    useState<AttendanceStatus>('present');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [deletingRecord, setDeletingRecord] =
    useState<AttendanceRecord | null>(null);

  const stats = useMemo(() => calculateAttendanceStats(records), [records]);
  const recordByDate = useMemo(() => {
    const map = new Map<string, AttendanceRecord>();
    for (const r of records) map.set(r.attendance_date, r);
    return map;
  }, [records]);

  const monthCells = useMemo(
    () => getMonthCalendarCells(viewYear, viewMonth),
    [viewYear, viewMonth]
  );

  const monthLabel = new Date(viewYear, viewMonth, 1).toLocaleDateString(
    'en-US',
    { month: 'long', year: 'numeric' }
  );

  const monthRecords = useMemo(() => {
    const prefix = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}`;
    return records.filter((r) => r.attendance_date.startsWith(prefix));
  }, [records, viewYear, viewMonth]);

  const openMarkModal = (dateStr: string) => {
    if (isWeekendDate(dateStr)) {
      showToast(
        'Weekends are excluded. Select a Monday–Friday working day.',
        'info'
      );
      return;
    }
    const existing = recordByDate.get(dateStr);
    setSelectedDate(dateStr);
    setSelectedStatus(existing?.status ?? 'present');
    setNotes(existing?.notes ?? '');
    setModalOpen(true);
  };

  const handleSaveAttendance = async () => {
    if (!user) return;
    if (isWeekendDate(selectedDate)) {
      showToast(
        'Attendance can only be marked for Monday–Friday working days.',
        'error'
      );
      return;
    }
    setSaving(true);
    try {
      const existing = recordByDate.get(selectedDate);
      await saveAttendanceRecord(user.id, {
        id: existing?.id,
        attendance_date: selectedDate,
        status: selectedStatus,
        notes,
      });
      showToast('Attendance saved.', 'success');
      setModalOpen(false);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Unable to save attendance.',
        'error'
      );
    } finally {
      setSaving(false);
    }
  };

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

  // Ring math (radius 44 => circumference ~276.46)
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset =
    circumference - (stats.rate / 100) * circumference;

  return (
    <div className="space-y-4">
      {/* Attendance Rate Ring + 3 Counters matching reference */}
      <Card className="flex flex-col items-center py-6">
        <div className="relative flex h-32 w-32 items-center justify-center">
          <svg className="h-32 w-32 -rotate-90" viewBox="0 0 112 112">
            <circle
              cx="56"
              cy="56"
              r={radius}
              stroke="var(--ih-primary-soft)"
              strokeWidth="10"
              fill="none"
            />
            <circle
              cx="56"
              cy="56"
              r={radius}
              stroke="var(--ih-primary)"
              strokeWidth="10"
              strokeLinecap="round"
              fill="none"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              className="transition-all duration-500"
            />
          </svg>
          <div className="absolute text-center">
            <p className="text-2xl font-extrabold text-[var(--ih-text)]">
              {stats.rate}%
            </p>
            <p className="text-[10px] font-medium text-[var(--ih-text-secondary)]">
              Attendance Rate
            </p>
          </div>
        </div>

        <div className="mt-5 grid w-full grid-cols-3 gap-2 border-t border-[var(--ih-border)] pt-4 text-center">
          <div>
            <div className="inline-flex items-center justify-center text-[var(--ih-success)]">
              <CheckCircle2 className="h-4 w-4" />
            </div>
            <p className="mt-1 text-lg font-extrabold text-[var(--ih-text)]">
              {stats.present}
            </p>
            <p className="text-xs text-[var(--ih-text-secondary)]">Present</p>
          </div>
          <div>
            <div className="inline-flex items-center justify-center text-[var(--ih-danger)]">
              <XCircle className="h-4 w-4" />
            </div>
            <p className="mt-1 text-lg font-extrabold text-[var(--ih-text)]">
              {stats.absent}
            </p>
            <p className="text-xs text-[var(--ih-text-secondary)]">Absent</p>
          </div>
          <div>
            <div className="inline-flex items-center justify-center text-[var(--ih-warning)]">
              <Clock className="h-4 w-4" />
            </div>
            <p className="mt-1 text-lg font-extrabold text-[var(--ih-text)]">
              {stats.leave}
            </p>
            <p className="text-xs text-[var(--ih-text-secondary)]">Leave</p>
          </div>
        </div>

        <div className="mt-4 w-full px-2">
          <Button
            fullWidth
            onClick={() => {
              const today = toLocalDateString();
              if (isWeekendDate(today)) {
                setSelectedDate('');
                setModalOpen(true);
              } else {
                openMarkModal(today);
              }
            }}
          >
            Mark Attendance
          </Button>
        </div>
      </Card>

      {/* Monthly Attendance Calendar */}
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
          {monthCells.map((cell, idx) => {
            if (!cell.date || !cell.dayNumber) {
              return <div key={`empty-${idx}`} className="h-9" />;
            }
            const record = recordByDate.get(cell.date);
            const weekend = isWeekendDate(cell.date);

            let cellClass =
              'bg-transparent text-[var(--ih-text)] hover:bg-[var(--ih-surface-muted)]';
            if (record?.status === 'present') {
              cellClass = 'bg-[var(--ih-primary)] text-white font-bold';
            } else if (record?.status === 'absent') {
              cellClass =
                'bg-[var(--ih-danger-soft)] text-[var(--ih-danger)] font-bold';
            } else if (record?.status === 'leave') {
              cellClass =
                'bg-[var(--ih-warning-soft)] text-[var(--ih-warning)] font-bold';
            } else if (weekend) {
              cellClass = 'text-[var(--ih-text-muted)] opacity-50';
            }

            return (
              <button
                key={cell.date}
                type="button"
                onClick={() => openMarkModal(cell.date!)}
                className={`mx-auto flex h-9 w-9 items-center justify-center rounded-full text-xs transition-colors ${cellClass}`}
              >
                {cell.dayNumber}
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-center gap-5 border-t border-[var(--ih-border)] pt-3 text-[11px] text-[var(--ih-text-secondary)]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[var(--ih-primary)]" />
            Present
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[var(--ih-danger)]" />
            Absent
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[var(--ih-warning)]" />
            Leave
          </span>
        </div>
      </Card>

      {/* Month History */}
      <section className="space-y-2.5">
        <h2 className="text-sm font-bold text-[var(--ih-text)]">
          {monthLabel} History
        </h2>
        {monthRecords.length === 0 ? (
          <EmptyState
            icon={<CalendarCheck2 className="h-5 w-5" />}
            title="No attendance records yet"
            description="Tap any weekday on the calendar or click Mark Attendance to record your presence manually."
          />
        ) : (
          <div className="space-y-2">
            {monthRecords.map((record) => (
              <Card
                key={record.id}
                className="flex items-center justify-between gap-3 py-3"
              >
                <div>
                  <p className="text-sm font-semibold text-[var(--ih-text)]">
                    {formatDisplayDate(record.attendance_date)}
                  </p>
                  {record.notes && (
                    <p className="text-xs text-[var(--ih-text-secondary)]">
                      {record.notes}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <Badge
                    variant={
                      record.status === 'present'
                        ? 'primary'
                        : record.status === 'absent'
                          ? 'danger'
                          : 'warning'
                    }
                  >
                    {record.status.charAt(0).toUpperCase() +
                      record.status.slice(1)}
                  </Badge>
                  <button
                    type="button"
                    onClick={() => openMarkModal(record.attendance_date)}
                    className="text-xs font-semibold text-[var(--ih-primary)] hover:underline"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeletingRecord(record)}
                    aria-label="Delete attendance record"
                    className="rounded-lg p-1.5 text-[var(--ih-danger)] hover:bg-[var(--ih-danger-soft)]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Mark Attendance"
        subtitle="Attendance is tracked independently from your logbook entries."
      >
        <div className="space-y-4">
          <Input
            label="Working Date"
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
          />

          <div className="space-y-1.5">
            <span className="block text-xs font-semibold text-[var(--ih-text-secondary)]">
              Status
            </span>
            <div className="grid grid-cols-3 gap-2">
              {(['present', 'absent', 'leave'] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setSelectedStatus(status)}
                  className={`rounded-2xl border py-2.5 text-xs font-bold capitalize transition-colors ${
                    selectedStatus === status
                      ? 'border-[var(--ih-primary)] bg-[var(--ih-primary)] text-white'
                      : 'border-[var(--ih-border)] bg-[var(--ih-surface)] text-[var(--ih-text-secondary)]'
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>
          </div>

          <Input
            label="Note (optional)"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button
              loading={saving}
              disabled={!selectedDate}
              onClick={() => void handleSaveAttendance()}
            >
              Save Attendance
            </Button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(deletingRecord)}
        title="Delete Attendance Record"
        description={
          deletingRecord
            ? `Remove attendance record for ${formatDisplayDate(deletingRecord.attendance_date)}?`
            : ''
        }
        onClose={() => setDeletingRecord(null)}
        onConfirm={async () => {
          if (!user || !deletingRecord) return;
          await deleteAttendanceRecord(user.id, deletingRecord.id);
          showToast('Attendance record removed.', 'success');
          setDeletingRecord(null);
        }}
      />
    </div>
  );
}