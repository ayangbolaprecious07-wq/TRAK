import { db } from '@/lib/dexie';
import {
  calculateInternshipProgress,
  isWeekendDate,
  toLocalDateString,
} from '@/utils/internship';
import { createNotification } from './dataService';
import type {
  AttendanceRecord,
  InternshipInformationRecord,
  TaskRecord,
  UserPreferencesRecord,
} from '@/types/database';

export async function requestBrowserNotificationPermission(): Promise<NotificationPermission> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'denied';
  }
  return Notification.requestPermission();
}

function sendBrowserAlert(title: string, body: string): void {
  if (
    typeof window === 'undefined' ||
    !('Notification' in window) ||
    Notification.permission !== 'granted'
  ) {
    return;
  }
  try {
    new Notification(title, {
      body,
      icon: '/icons/trak-192.png',
      tag: `internhub-${title}`,
    });
  } catch {
    // Ignore browser environments that require service-worker-only notifications
  }
}

export async function evaluateAppNotifications(params: {
  userId: string;
  tasks: TaskRecord[];
  attendance: AttendanceRecord[];
  internship: InternshipInformationRecord | null;
  preferences: UserPreferencesRecord | null;
}): Promise<void> {
  const { userId, tasks, attendance, internship, preferences } = params;
  const today = toLocalDateString();
  const existingNotifications = await db.notifications
    .where('user_id')
    .equals(userId)
    .toArray();
  const existingKeys = new Set(existingNotifications.map((n) => n.id));

  const notifyOnce = async (
    deterministicId: string,
    title: string,
    message: string,
    category: 'task' | 'attendance' | 'milestone',
    relatedEntityId: string | null = null
  ) => {
    const scopedId = userId + ':' + deterministicId;
    if (existingKeys.has(scopedId) || existingKeys.has(deterministicId)) return;
    await createNotification(userId, {
      id: scopedId,
      title,
      message,
      category,
      related_entity_id: relatedEntityId,
    });
    existingKeys.add(scopedId);
    if (preferences?.browser_notifications_enabled) {
      sendBrowserAlert(title, message);
    }
  };

  // 1. Overdue and Today's Task Deadlines
  for (const task of tasks) {
    if (task.completed || !task.due_date) continue;
    if (task.due_date < today && (preferences?.notify_overdue_tasks ?? true)) {
      await notifyOnce(
        `overdue:${task.id}:${task.due_date}`,
        'Overdue Internship Task',
        `"${task.title}" was due on ${task.due_date}.`,
        'task',
        task.id
      );
    } else if (
      task.due_date === today &&
      (preferences?.notify_task_deadlines ?? true)
    ) {
      await notifyOnce(
        `due-today:${task.id}:${today}`,
        'Task Due Today',
        `"${task.title}" is scheduled for today.`,
        'task',
        task.id
      );
    }
  }

  // 2. Working-day Attendance Reminder (only when internship is active today)
  if (
    (preferences?.notify_attendance_reminders ?? true) &&
    internship &&
    today >= internship.start_date &&
    today <= internship.end_date &&
    !isWeekendDate(today)
  ) {
    const markedToday = attendance.some((a) => a.attendance_date === today);
    if (!markedToday) {
      await notifyOnce(
        `attendance-reminder:${today}`,
        'Daily Logbook Reminder',
        'Add your daily logbook entry to mark attendance for today.',
        'attendance'
      );
    }
  }

  // 3. Internship Milestone Alerts (25%, 50%, 75%, 100%)
  if (preferences?.notify_milestones ?? true) {
    const progress = calculateInternshipProgress(internship);
    if (progress.hasValidDates) {
      for (const milestone of [25, 50, 75, 100]) {
        if (progress.percentage >= milestone) {
          await notifyOnce(
            `milestone:${internship?.id}:${milestone}`,
            `Internship Milestone: ${milestone}%`,
            milestone === 100
              ? 'You have reached 100% of your internship duration. Consider compiling your Final Internship Report.'
              : `You have completed ${milestone}% (${progress.daysCompleted} days) of your internship period.`,
            'milestone',
            internship?.id ?? null
          );
        }
      }
    }
  }
}


