import type {
  AttendanceRecord,
  InternshipInformationRecord,
  LogbookEntryRecord,
} from '@/types/database';

export interface InternshipProgressSummary {
  hasValidDates: boolean;
  totalDays: number;
  daysCompleted: number;
  daysRemaining: number;
  percentage: number;
  totalWeeks: number;
  currentWeek: number;
}

export interface WeekDaySlot {
  label: string;
  shortLabel: string;
  date: string; // YYYY-MM-DD
}

export interface AttendanceStatsSummary {
  total: number;
  present: number;
  absent: number;
  leave: number;
  rate: number;
}

export function toLocalDateString(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseDateOnly(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return new Date(NaN);
  return new Date(y, m - 1, d, 0, 0, 0, 0);
}

export function addDays(dateStr: string, days: number): string {
  const date = parseDateOnly(dateStr);
  date.setDate(date.getDate() + days);
  return toLocalDateString(date);
}

export function formatDisplayDate(dateStr: string): string {
  const date = parseDateOnly(dateStr);
  if (Number.isNaN(date.getTime())) return dateStr;
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatShortWeekdayDate(dateStr: string): string {
  const date = parseDateOnly(dateStr);
  if (Number.isNaN(date.getTime())) return dateStr;
  return date.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

export function getGreetingForHour(hour: number = new Date().getHours()): string {
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function calculateInternshipProgress(
  info: InternshipInformationRecord | null,
  referenceDate: Date = new Date()
): InternshipProgressSummary {
  if (!info?.start_date || !info?.end_date) {
    return {
      hasValidDates: false,
      totalDays: 0,
      daysCompleted: 0,
      daysRemaining: 0,
      percentage: 0,
      totalWeeks: 4,
      currentWeek: 1,
    };
  }

  const start = parseDateOnly(info.start_date);
  const end = parseDateOnly(info.end_date);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) {
    return {
      hasValidDates: false,
      totalDays: 0,
      daysCompleted: 0,
      daysRemaining: 0,
      percentage: 0,
      totalWeeks: 4,
      currentWeek: 1,
    };
  }

  // Count completed working days before today. Calendar dates avoid DST shifts.
  const dayNumber = (date: Date) =>
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000;
  const first = dayNumber(start);
  const last = dayNumber(end);
  const today = dayNumber(referenceDate);
  let totalDays = 0;
  let daysCompleted = 0;
  for (let day = first; day <= last; day++) {
    const weekday = new Date(day * 86_400_000).getUTCDay();
    if (weekday === 0 || weekday === 6) continue;
    totalDays++;
    if (day < today) daysCompleted++;
  }
  const daysRemaining = totalDays - daysCompleted;
  const percentage = totalDays ? Math.round(daysCompleted / totalDays * 100) : 0;
  const mondayOffset = (start.getDay() + 6) % 7;
  const totalWeeks = Math.max(1, Math.ceil((last - first + 1 + mondayOffset) / 7));
  const currentWeek = Math.min(totalWeeks, Math.max(1, Math.floor((today - first + mondayOffset) / 7) + 1));
  return { hasValidDates: true, totalDays, daysCompleted, daysRemaining, percentage, totalWeeks, currentWeek };
}

/**
 * Returns the Monday-Friday working week slots for a given internship week number.
 * Falls back to the current calendar week Monday when internship dates are not yet configured.
 */
export function getWeekDateRange(
  internshipStartDate: string | null | undefined,
  weekNumber: number
): { monday: string; friday: string; days: WeekDaySlot[] } {
  const baseDate = internshipStartDate
    ? parseDateOnly(internshipStartDate)
    : new Date();
  const safeBase = Number.isNaN(baseDate.getTime()) ? new Date() : baseDate;

  // Align to Monday of the week containing safeBase
  const dayOfWeek = safeBase.getDay(); // 0=Sun..6=Sat
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const week1Monday = new Date(
    safeBase.getFullYear(),
    safeBase.getMonth(),
    safeBase.getDate() + diffToMonday
  );

  const mondayDate = new Date(week1Monday);
  mondayDate.setDate(week1Monday.getDate() + (Math.max(1, weekNumber) - 1) * 7);

  const shortLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
  const fullLabels = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
  const days: WeekDaySlot[] = shortLabels.map((shortLabel, index) => {
    const d = new Date(mondayDate);
    d.setDate(mondayDate.getDate() + index);
    return {
      label: fullLabels[index]!,
      shortLabel,
      date: toLocalDateString(d),
    };
  });

  return {
    monday: days[0]!.date,
    friday: days[4]!.date,
    days,
  };
}

export function getWeekNumberForDate(
  internshipStartDate: string | null | undefined,
  targetDateStr: string
): number {
  const { monday } = getWeekDateRange(internshipStartDate, 1);
  const w1Monday = parseDateOnly(monday);
  const target = parseDateOnly(targetDateStr);
  if (Number.isNaN(w1Monday.getTime()) || Number.isNaN(target.getTime())) return 1;
  const diffDays = Math.floor((target.getTime() - w1Monday.getTime()) / 86_400_000);
  return Math.max(1, Math.floor(diffDays / 7) + 1);
}

export function isWeekendDate(dateStr: string): boolean {
  const date = parseDateOnly(dateStr);
  if (Number.isNaN(date.getTime())) return false;
  const day = date.getDay();
  return day === 0 || day === 6;
}

export function calculateAttendanceStats(
  records: AttendanceRecord[]
): AttendanceStatsSummary {
  const present = records.filter((r) => r.status === 'present').length;
  const absent = records.filter((r) => r.status === 'absent').length;
  const leave = records.filter((r) => r.status === 'leave').length;
  const total = records.length;
  const rate = total > 0 ? Math.round((present / total) * 100) : 0;

  return { total, present, absent, leave, rate };
}

/**
 * Generates a Monday-first monthly calendar grid matching the TRAK UI specification.
 */
export function getMonthCalendarCells(
  year: number,
  monthIndex: number
): Array<{ date: string | null; dayNumber: number | null }> {
  const firstDay = new Date(year, monthIndex, 1);
  const lastDay = new Date(year, monthIndex + 1, 0);
  const daysInMonth = lastDay.getDate();

  // Convert JS getDay (0=Sun..6=Sat) to Monday-first offset (0=Mon..6=Sun)
  const startOffset = (firstDay.getDay() + 6) % 7;

  const cells: Array<{ date: string | null; dayNumber: number | null }> = [];
  for (let i = 0; i < startOffset; i += 1) {
    cells.push({ date: null, dayNumber: null });
  }

  for (let day = 1; day <= daysInMonth; day += 1) {
    const date = `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    cells.push({ date, dayNumber: day });
  }

  while (cells.length % 7 !== 0) {
    cells.push({ date: null, dayNumber: null });
  }

  return cells;
}

export function groupLogbookByMonth(
  entries: LogbookEntryRecord[]
): Record<string, LogbookEntryRecord[]> {
  return entries.reduce<Record<string, LogbookEntryRecord[]>>((acc, entry) => {
    const monthKey = entry.entry_date.slice(0, 7);
    if (!acc[monthKey]) acc[monthKey] = [];
    acc[monthKey]!.push(entry);
    return acc;
  }, {});
}

export function formatMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  if (!y || !m) return monthKey;
  return new Date(y, m - 1, 1).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });
}

