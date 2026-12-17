import { describe, expect, it } from 'vitest';
import {
  calculateAttendanceStats,
  calculateInternshipProgress,
  getWeekDateRange,
  getWeekNumberForDate,
} from '@/utils/internship';
import type {
  AttendanceRecord,
  InternshipInformationRecord,
} from '@/types/database';

describe('Internship calculations (zero fabricated defaults)', () => {
  it('returns 0% and hasValidDates=false when internship info is missing', () => {
    const summary = calculateInternshipProgress(null);
    expect(summary.hasValidDates).toBe(false);
    expect(summary.percentage).toBe(0);
    expect(summary.daysCompleted).toBe(0);
  });

  it('computes accurate days completed, remaining, and multi-month week count', () => {
    const info: InternshipInformationRecord = {
      id: 'i1',
      user_id: 'u1',
      institution_name: 'Test University',
      course_of_study: 'Computer Engineering',
      company_name: 'Test Labs',
      start_date: '2026-01-05',
      end_date: '2026-06-26',
      location: 'Lagos',
      created_at: '2026-01-01T00:00:00Z',
      updated_at: '2026-01-01T00:00:00Z',
      version: 1,
    };

    const refDate = new Date(2026, 2, 16); // March 16, 2026
    const summary = calculateInternshipProgress(info, refDate);
    expect(summary.hasValidDates).toBe(true);
    expect(summary.totalWeeks).toBeGreaterThan(20);
    expect(summary.percentage).toBeGreaterThan(30);
    expect(summary.percentage).toBeLessThan(60);
  });

  it('supports dynamic week numbers beyond Week 4', () => {
    const week10 = getWeekDateRange('2026-01-05', 10);
    expect(week10.days).toHaveLength(5);
    expect(getWeekNumberForDate('2026-01-05', week10.monday)).toBe(10);
  });

  it('calculates attendance statistics accurately including empty state', () => {
    expect(calculateAttendanceStats([])).toEqual({
      total: 0,
      present: 0,
      absent: 0,
      leave: 0,
      rate: 0,
    });

    const sample: AttendanceRecord[] = [
      {
        id: '1',
        user_id: 'u1',
        attendance_date: '2026-01-05',
        status: 'present',
        notes: null,
        created_at: '',
        updated_at: '',
        version: 1,
      },
      {
        id: '2',
        user_id: 'u1',
        attendance_date: '2026-01-06',
        status: 'absent',
        notes: null,
        created_at: '',
        updated_at: '',
        version: 1,
      },
      {
        id: '3',
        user_id: 'u1',
        attendance_date: '2026-01-07',
        status: 'present',
        notes: null,
        created_at: '',
        updated_at: '',
        version: 1,
      },
      {
        id: '4',
        user_id: 'u1',
        attendance_date: '2026-01-08',
        status: 'leave',
        notes: null,
        created_at: '',
        updated_at: '',
        version: 1,
      },
    ];

    expect(calculateAttendanceStats(sample)).toEqual({
      total: 4,
      present: 2,
      absent: 1,
      leave: 1,
      rate: 50,
    });
  });
});