import { useState } from 'react';
import { CalendarDays, Check, ChevronDown, ChevronRight, ChevronUp, FileText, Pencil, Plus, Trash2 } from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useToast } from '@/components/ui/Toast';
import { useAuth } from '@/features/auth/AuthContext';
import { db } from '@/lib/dexie';
import { deleteLogbookEntry } from '@/services/dataService';
import type { LogbookEntryRecord } from '@/types/database';
import { calculateInternshipProgress, formatDisplayDate, formatMonthLabel, getWeekDateRange, getWeekNumberForDate, parseDateOnly, toLocalDateString } from '@/utils/internship';
import { LogbookEntryModal } from './LogbookEntryModal';

export function LogbookPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const internship = useLiveQuery(async () => user ? (await db.internship_information.where('user_id').equals(user.id).first()) ?? null : null, [user?.id], null);

  const progress = calculateInternshipProgress(internship ?? null);
  const [mode, setMode] = useState<'weekly' | 'monthly'>('weekly');
  const [expanded, setExpanded] = useState<number | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [modal, setModal] = useState(false);
  const [date, setDate] = useState(toLocalDateString());
  const [editing, setEditing] = useState<LogbookEntryRecord | null>(null);
  const [deleting, setDeleting] = useState<LogbookEntryRecord | null>(null);
  const [weekLimit, setWeekLimit] = useState(8);
  const [entryLimit, setEntryLimit] = useState(20);
  const active = expanded ?? progress.currentWeek;
  const activeRange = getWeekDateRange(internship?.start_date, active || 1);

  // Read index keys for the summary without loading every entry's text.
  const dateKeys = useLiveQuery(async () => {
    if (!user) return [];
    const keys = await db.logbook_entries.where('[user_id+entry_date]')
      .between([user.id, '0000-01-01'], [user.id, '9999-12-31'], true, true)
      .keys();
    return keys.flatMap(key =>
      Array.isArray(key) && typeof key[1] === 'string' ? [key[1]] : []
    );
  }, [user?.id], []);
  const weeklyEntries = useLiveQuery(async () => {
    if (!user || mode !== 'weekly' || !active) return [];
    return db.logbook_entries.where('[user_id+entry_date]')
      .between([user.id, activeRange.monday], [user.id, activeRange.friday], true, true)
      .toArray();
  }, [user?.id, mode, active, activeRange.monday, activeRange.friday], []);
  const monthlyRows = useLiveQuery(async () => {
    if (!user || mode !== 'monthly') return [];
    return db.logbook_entries.where('[user_id+entry_date]')
      .between([user.id, '0000-01-01'], [user.id, '9999-12-31'], true, true)
      .reverse().limit(entryLimit + 1).toArray();
  }, [user?.id, mode, entryLimit], []);
  const entries = mode === 'weekly' ? weeklyEntries : monthlyRows.slice(0, entryLimit);
  const loggedWeekNumbers = new Set(dateKeys.map(day => getWeekNumberForDate(internship?.start_date, day)));
  const totalWeeks = progress.hasValidDates ? progress.totalWeeks : Math.max(1, ...loggedWeekNumbers);
  const allWeeks = Array.from({ length: totalWeeks }, (_, i) => i + 1);
  // Start with the current week and recent history, followed by future weeks.
  const weeks = [
    ...allWeeks.filter(week => week <= progress.currentWeek).reverse(),
    ...allWeeks.filter(week => week > progress.currentWeek),
  ];
  const loggedWeeks = loggedWeekNumbers.size;
  const openEntry = (day: string, entry: LogbookEntryRecord | null = null) => {
    setDate(day); setEditing(entry); setModal(true);
  };
  const months = [...new Set(entries.map(e => e.entry_date.slice(0, 7)))].sort().reverse();
  const removeEntry = async () => {
    if (!user || !deleting) return;
    try {
      await deleteLogbookEntry(user.id, deleting.id);
      showToast('Logbook entry deleted.', 'success');
      setDeleting(null);
    } catch {
      showToast('Unable to delete the entry.', 'error');
    }
  };
  return (
    <div className="mx-auto max-w-2xl space-y-4 pb-6">
      <section className="flex items-center gap-3 rounded-2xl bg-[var(--ih-primary-soft)] p-4">
        <FileText className="h-8 w-8 shrink-0 text-[var(--ih-primary)]" />
        <div className="flex-1">
          <h1 className="font-bold text-[var(--ih-text)]">Your Internship Journal</h1>
          <p className="text-xs leading-relaxed text-[var(--ih-text-secondary)]">Document your activities and build your professional record.</p>
        </div>
        <div className="border-l border-[var(--ih-border)] pl-3 text-center">
          <strong className="block text-xl text-[var(--ih-text)]">{loggedWeeks} / {totalWeeks}</strong>
          <span className="text-[10px] text-[var(--ih-text-secondary)]">Weeks Logged</span>
        </div>
      </section>
      <div className="mx-auto flex max-w-md rounded-full border border-[var(--ih-border)] p-1">
        {(['weekly', 'monthly'] as const).map(view => <button key={view} type="button" onClick={() => setMode(view)} className={`flex-1 rounded-full py-2 text-sm font-semibold ${mode === view ? 'bg-[var(--ih-primary)] text-white' : 'text-[var(--ih-text-secondary)]'}`}>{view === 'weekly' ? 'Weekly View' : 'Monthly View'}</button>)}
      </div>
      {mode === 'weekly' ? weeks.slice(0, weekLimit).map(week => {
        const range = getWeekDateRange(internship?.start_date, week);
        const days = range.days.filter(d => !internship || (d.date >= internship.start_date && d.date <= internship.end_date));
        const isOpen = active === week;
        const day = days.find(d => d.date === selected)?.date ?? days.find(d => d.date === toLocalDateString())?.date ?? days[0]?.date;
        const entry = entries.find(e => e.entry_date === day);
        return <section key={week} className={`overflow-hidden rounded-2xl border ${isOpen ? 'border-[var(--ih-primary)]' : 'border-[var(--ih-border)]'} bg-[var(--ih-surface)]`}>
          <button type="button" onClick={() => { setExpanded(isOpen ? 0 : week); setSelected(null); }} aria-expanded={isOpen} className={`flex w-full items-center gap-3 px-4 py-3 text-left ${isOpen ? 'bg-[var(--ih-primary-soft)]' : ''}`}>
            <CalendarDays className="h-6 w-6 text-[var(--ih-primary)]" />
            <span className="flex-1"><strong className="block text-[var(--ih-text)]">Week {week}</strong><span className="text-xs text-[var(--ih-text-secondary)]">{formatDisplayDate(days[0]?.date ?? range.monday)} – {formatDisplayDate(days[days.length - 1]?.date ?? range.friday)}</span></span>
            {isOpen ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
          </button>
          {isOpen && <div className="space-y-3 p-3">
            <div className="grid grid-cols-5 gap-1.5">
              {days.map(slot => {
                const logged = entries.some(e => e.entry_date === slot.date);
                return <button key={slot.date} type="button" onClick={() => setSelected(slot.date)} className={`rounded-xl px-1 py-3 text-center text-xs ${day === slot.date ? 'bg-[var(--ih-primary)] text-white' : logged ? 'bg-emerald-100 text-emerald-900' : 'bg-[var(--ih-surface-muted)] text-[var(--ih-text-secondary)]'}`}>
                  <strong className="block">{slot.shortLabel}</strong>
                  <span className="mt-1 block">{parseDateOnly(slot.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
                  <span className="mt-2 flex justify-center">{logged ? <Check className="h-4 w-4" /> : <span className="h-3.5 w-3.5 rounded-full border border-current opacity-60" />}</span>
                </button>;
              })}
            </div>
            {day && <div className="space-y-2 rounded-xl bg-[var(--ih-surface-muted)] p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <strong className="text-sm text-[var(--ih-text)]">{parseDateOnly(day).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' })}</strong>
                {entry && <span className="rounded-full bg-emerald-100 px-2 py-1 text-xs font-semibold text-emerald-800">Entry Added</span>}
              </div>
              {entry ? <div className="space-y-2 rounded-xl bg-[var(--ih-primary-soft)] p-3">
                <p className="font-semibold text-[var(--ih-text)]">{entry.title}</p>
                <p className="text-sm text-[var(--ih-text-secondary)]">{entry.description}</p>
                <div className="flex gap-3 text-xs font-semibold">
                  <button type="button" onClick={() => openEntry(day, entry)} className="inline-flex items-center gap-1 text-[var(--ih-primary)]"><Pencil className="h-3.5 w-3.5" /> Edit</button>
                  <button type="button" onClick={() => setDeleting(entry)} className="inline-flex items-center gap-1 text-[var(--ih-danger)]"><Trash2 className="h-3.5 w-3.5" /> Delete</button>
                </div>
              </div> : <p className="text-sm text-[var(--ih-text-secondary)]">No entry for this day yet.</p>}
              {!entry && <button type="button" onClick={() => openEntry(day)} className="flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--ih-primary)] py-2.5 text-sm font-semibold text-[var(--ih-primary)]"><Pencil className="h-4 w-4" /> Add Log for This Day</button>}
            </div>}
          </div>}
        </section>;
      }) : months.length ? months.map(month => <section key={month} className="space-y-2 rounded-2xl border border-[var(--ih-border)] bg-[var(--ih-surface)] p-4">
        <h2 className="font-bold text-[var(--ih-text)]">{formatMonthLabel(month)}</h2>
        {entries.filter(e => e.entry_date.startsWith(month)).map(e => <button key={e.id} type="button" onClick={() => openEntry(e.entry_date, e)} className="flex w-full items-center justify-between gap-2 border-t border-[var(--ih-border)] py-2 text-left text-sm"><span><strong>{e.title}</strong><span className="block text-xs text-[var(--ih-text-secondary)]">{formatDisplayDate(e.entry_date)}</span></span><ChevronRight className="h-4 w-4" /></button>)}
      </section>) : <p className="text-center text-sm text-[var(--ih-text-secondary)]">No logbook entries yet.</p>}
      {mode === 'weekly' && weekLimit < weeks.length && <button type="button" onClick={() => setWeekLimit(n => n + 8)} className="w-full rounded-xl border border-[var(--ih-border)] py-3 text-sm font-semibold text-[var(--ih-primary)]">Load more weeks</button>}
      {mode === 'monthly' && monthlyRows.length > entryLimit && <button type="button" onClick={() => setEntryLimit(n => n + 20)} className="w-full rounded-xl border border-[var(--ih-border)] py-3 text-sm font-semibold text-[var(--ih-primary)]">Load more entries</button>}
      <button type="button" aria-label="Add logbook entry" onClick={() => openEntry(toLocalDateString())} className="fixed bottom-20 right-4 z-30 flex h-14 w-14 items-center justify-center rounded-full bg-[var(--ih-primary)] text-white shadow-lg"><Plus className="h-7 w-7" /></button>
      <LogbookEntryModal open={modal} onClose={() => setModal(false)} internshipStartDate={internship?.start_date} defaultDate={date} editingEntry={editing} />
      <ConfirmDialog open={Boolean(deleting)} title="Delete Logbook Entry" description={deleting ? `Delete "${deleting.title}"?` : ''} onClose={() => setDeleting(null)} onConfirm={() => void removeEntry()} />
    </div>
  );
}




