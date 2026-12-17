import { useMemo, useState } from 'react';
import {
  BookOpen,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { useToast } from '@/components/ui/Toast';
import { useAuth } from '@/features/auth/AuthContext';
import { db } from '@/lib/dexie';
import { deleteLogbookEntry } from '@/services/dataService';
import type { LogbookEntryRecord } from '@/types/database';
import {
  calculateInternshipProgress,
  formatDisplayDate,
  formatMonthLabel,
  formatShortWeekdayDate,
  getWeekDateRange,
  getWeekNumberForDate,
  groupLogbookByMonth,
  isWeekendDate,
  toLocalDateString,
} from '@/utils/internship';
import { LogbookEntryModal } from './LogbookEntryModal';

export function LogbookPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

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

  const entries = useLiveQuery(
    async () => {
      if (!user) return [];
      const rows = await db.logbook_entries
        .where('user_id')
        .equals(user.id)
        .toArray();
      return rows.sort((a, b) => a.entry_date.localeCompare(b.entry_date));
    },
    [user?.id],
    []
  );

  const progress = calculateInternshipProgress(internship);
  const maxEntryWeek = entries.reduce(
    (max, item) => Math.max(max, item.week_number),
    1
  );
  const totalWeeksAvailable = Math.max(4, progress.totalWeeks, maxEntryWeek);

  const [selectedWeek, setSelectedWeek] = useState<number>(1);
  const [viewMode, setViewMode] = useState<'weekly' | 'monthly'>('weekly');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<LogbookEntryRecord | null>(
    null
  );
  const [deletingEntry, setDeletingEntry] = useState<LogbookEntryRecord | null>(
    null
  );
  const [defaultModalDate, setDefaultModalDate] = useState<string>(() => {
    const today = toLocalDateString();
    return isWeekendDate(today)
      ? getWeekDateRange(null, 1).monday
      : today;
  });

  const activeWeek = Math.min(Math.max(1, selectedWeek), totalWeeksAvailable);
  const weekInfo = useMemo(
    () => getWeekDateRange(internship?.start_date, activeWeek),
    [internship?.start_date, activeWeek]
  );

  const weekEntries = useMemo(
    () =>
      entries.filter(
        (entry) =>
          entry.entry_date >= weekInfo.monday &&
          entry.entry_date <= weekInfo.friday
      ),
    [entries, weekInfo]
  );

  const weekHoursTotal = weekEntries.reduce(
    (sum, item) => sum + (item.hours_spent ?? 0),
    0
  );

  const monthlyGroups = useMemo(() => groupLogbookByMonth(entries), [entries]);
  const monthKeys = useMemo(
    () => Object.keys(monthlyGroups).sort((a, b) => b.localeCompare(a)),
    [monthlyGroups]
  );

  const openNewEntryForDate = (date?: string) => {
    const fallback = date ?? weekInfo.days[0]!.date;
    setEditingEntry(null);
    setDefaultModalDate(fallback);
    setModalOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!user || !deletingEntry) return;
    await deleteLogbookEntry(user.id, deletingEntry.id);
    showToast('Logbook entry deleted.', 'success');
    setDeletingEntry(null);
  };

  const weekNumbers = Array.from(
    { length: totalWeeksAvailable },
    (_, i) => i + 1
  );

  return (
    <div className="space-y-4">
      {/* View switcher: Weekly Logbook vs Monthly Summaries */}
      <div className="flex items-center justify-between gap-2">
        <div className="inline-flex rounded-2xl border border-[var(--ih-border)] bg-[var(--ih-surface)] p-1">
          <button
            type="button"
            onClick={() => setViewMode('weekly')}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition-colors ${
              viewMode === 'weekly'
                ? 'bg-[var(--ih-primary)] text-white'
                : 'text-[var(--ih-text-secondary)]'
            }`}
          >
            Weekly View
          </button>
          <button
            type="button"
            onClick={() => setViewMode('monthly')}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition-colors ${
              viewMode === 'monthly'
                ? 'bg-[var(--ih-primary)] text-white'
                : 'text-[var(--ih-text-secondary)]'
            }`}
          >
            Monthly Summaries
          </button>
        </div>

        <Button
          size="sm"
          leftIcon={<Plus className="h-4 w-4" />}
          onClick={() => {
            const today = toLocalDateString();
            const targetWeek = getWeekNumberForDate(
              internship?.start_date,
              today
            );
            if (!isWeekendDate(today) && targetWeek === activeWeek) {
              openNewEntryForDate(today);
            } else {
              const firstEmptyDay = weekInfo.days.find(
                (slot) => !weekEntries.some((e) => e.entry_date === slot.date)
              );
              openNewEntryForDate(firstEmptyDay?.date ?? weekInfo.monday);
            }
          }}
        >
          Add Entry
        </Button>
      </div>

      {viewMode === 'weekly' ? (
        <>
          {/* Dynamic Week Navigation (supports all weeks of internship, not capped at 4) */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedWeek((w) => Math.max(1, w - 1))}
              disabled={activeWeek <= 1}
              aria-label="Previous week"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--ih-border)] bg-[var(--ih-surface)] text-[var(--ih-text-secondary)] disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <div className="no-scrollbar flex flex-1 items-center gap-2 overflow-x-auto py-0.5">
              {weekNumbers.map((weekNum) => (
                <button
                  key={weekNum}
                  type="button"
                  onClick={() => setSelectedWeek(weekNum)}
                  className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-bold transition-colors ${
                    activeWeek === weekNum
                      ? 'bg-[var(--ih-primary)] text-white shadow-sm'
                      : 'border border-[var(--ih-border)] bg-[var(--ih-surface)] text-[var(--ih-text-secondary)] hover:border-[var(--ih-primary)]'
                  }`}
                >
                  W{weekNum}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() =>
                setSelectedWeek((w) => Math.min(totalWeeksAvailable + 1, w + 1))
              }
              aria-label="Next week"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--ih-border)] bg-[var(--ih-surface)] text-[var(--ih-text-secondary)]"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {/* Weekly Hero Card matching reference */}
          <Card hero>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-2xl font-extrabold">
                  {weekEntries.length}{' '}
                  <span className="text-base font-semibold text-white/75">
                    / 5
                  </span>
                </p>
                <p className="text-xs text-white/80">
                  Entries this week
                  {weekHoursTotal > 0 ? ` • ${weekHoursTotal} hrs logged` : ''}
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs font-bold">Week {activeWeek}</p>
                <p className="text-[11px] text-white/80">
                  {formatDisplayDate(weekInfo.monday)} –{' '}
                  {formatDisplayDate(weekInfo.friday)}
                </p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-5 gap-2">
              {weekInfo.days.map((slot) => {
                const hasEntry = weekEntries.some(
                  (entry) => entry.entry_date === slot.date
                );
                return (
                  <button
                    key={slot.date}
                    type="button"
                    onClick={() => {
                      const existing = weekEntries.find(
                        (e) => e.entry_date === slot.date
                      );
                      if (existing) {
                        setEditingEntry(existing);
                        setModalOpen(true);
                      } else {
                        openNewEntryForDate(slot.date);
                      }
                    }}
                    className="flex flex-col items-center gap-1.5 rounded-xl bg-white/10 py-2 text-center hover:bg-white/20"
                  >
                    <span
                      className={`h-1.5 w-8 rounded-full ${
                        hasEntry ? 'bg-white' : 'bg-white/30'
                      }`}
                    />
                    <span className="text-[11px] font-semibold">
                      {slot.shortLabel}
                    </span>
                  </button>
                );
              })}
            </div>
          </Card>

          {/* Daily entries for selected week */}
          {weekEntries.length === 0 ? (
            <EmptyState
              icon={<BookOpen className="h-5 w-5" />}
              title="No logbook entries yet"
              description={`No activities have been recorded for Week ${activeWeek}. Tap any weekday above or click Add Entry to document your work.`}
              action={
                <Button
                  size="sm"
                  leftIcon={<Plus className="h-4 w-4" />}
                  onClick={() => openNewEntryForDate(weekInfo.monday)}
                >
                  Create Week {activeWeek} Entry
                </Button>
              }
            />
          ) : (
            <div className="space-y-3">
              {weekEntries.map((entry) => (
                <div key={entry.id} className="space-y-1.5">
                  <p className="px-1 text-xs font-semibold text-[var(--ih-text-secondary)]">
                    {formatShortWeekdayDate(entry.entry_date)}
                  </p>
                  <Card className="space-y-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-bold text-[var(--ih-text)]">
                            {entry.title}
                          </h3>
                          {entry.ai_assisted && (
                            <Badge variant="primary">
                              <Sparkles className="h-3 w-3" />
                              AI-Assisted
                            </Badge>
                          )}
                        </div>
                        <p className="whitespace-pre-line text-xs leading-relaxed text-[var(--ih-text-secondary)]">
                          {entry.description}
                        </p>
                      </div>

                      {entry.hours_spent !== null && (
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-[var(--ih-surface-muted)] px-2.5 py-1 text-xs font-semibold text-[var(--ih-text)]">
                          <Clock className="h-3 w-3 text-[var(--ih-primary)]" />
                          {entry.hours_spent} hrs
                        </span>
                      )}
                    </div>

                    <div className="flex items-center justify-end gap-2 border-t border-[var(--ih-border)] pt-2.5">
                      <Button
                        size="sm"
                        variant="ghost"
                        leftIcon={<Pencil className="h-3.5 w-3.5" />}
                        onClick={() => {
                          setEditingEntry(entry);
                          setModalOpen(true);
                        }}
                      >
                        Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        leftIcon={
                          <Trash2 className="h-3.5 w-3.5 text-[var(--ih-danger)]" />
                        }
                        onClick={() => setDeletingEntry(entry)}
                      >
                        <span className="text-[var(--ih-danger)]">Delete</span>
                      </Button>
                    </div>
                  </Card>
                </div>
              ))}
            </div>
          )}
        </>
      ) : (
        /* Monthly Summaries View grouped by calendar month */
        <div className="space-y-3">
          {monthKeys.length === 0 ? (
            <EmptyState
              icon={<CalendarDays className="h-5 w-5" />}
              title="No logbook entries yet"
              description="Monthly summaries are automatically compiled once you save daily logbook entries."
            />
          ) : (
            monthKeys.map((monthKey) => {
              const items = monthlyGroups[monthKey] ?? [];
              const totalHours = items.reduce(
                (acc, item) => acc + (item.hours_spent ?? 0),
                0
              );
              return (
                <Card key={monthKey} className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-base font-bold text-[var(--ih-text)]">
                        {formatMonthLabel(monthKey)}
                      </h3>
                      <p className="text-xs text-[var(--ih-text-secondary)]">
                        {items.length} {items.length === 1 ? 'entry' : 'entries'}
                        {totalHours > 0 ? ` • ${totalHours} total hours` : ''}
                      </p>
                    </div>
                    <Badge variant="primary">Month Summary</Badge>
                  </div>

                  <ul className="space-y-2 border-t border-[var(--ih-border)] pt-3">
                    {items.map((item) => (
                      <li
                        key={item.id}
                        className="flex items-start justify-between gap-2 text-xs"
                      >
                        <div>
                          <span className="font-semibold text-[var(--ih-text)]">
                            {formatDisplayDate(item.entry_date)}:
                          </span>{' '}
                          <span className="text-[var(--ih-text-secondary)]">
                            {item.title}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingEntry(item);
                            setModalOpen(true);
                          }}
                          className="shrink-0 font-semibold text-[var(--ih-primary)] hover:underline"
                        >
                          Edit
                        </button>
                      </li>
                    ))}
                  </ul>
                </Card>
              );
            })
          )}
        </div>
      )}

      <LogbookEntryModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        internshipStartDate={internship?.start_date}
        defaultDate={defaultModalDate}
        editingEntry={editingEntry}
      />

      <ConfirmDialog
        open={Boolean(deletingEntry)}
        title="Delete Logbook Entry"
        description={
          deletingEntry
            ? `Are you sure you want to delete "${deletingEntry.title}" (${deletingEntry.entry_date})?`
            : ''
        }
        onClose={() => setDeletingEntry(null)}
        onConfirm={() => void handleConfirmDelete()}
      />
    </div>
  );
}