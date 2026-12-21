import { db } from '@/lib/dexie';
import { getWeekNumberForDate } from '@/utils/internship';
import { sanitizeNullableText, sanitizeText } from '@/utils/sanitize';
import { enqueueSyncOperation, processSyncQueue } from './syncService';
import type {
  AttendanceRecord,
  AttendanceStatus,
  InternshipInformationRecord,
  LogbookEntryRecord,
  NotificationRecord,
  ProfileRecord,
  ReportRecord,
  ReportStatus,
  ReportType,
  SupervisorRecord,
  SupervisorType,
  TaskPriority,
  TaskRecord,
  UserPreferencesRecord,
} from '@/types/database';
import type { SyncTableName } from '@/types/app';

async function saveAndQueue<T extends { id: string; user_id: string; version: number }>(
  tableName: SyncTableName,
  record: T,
  baseVersion: number
): Promise<T> {
  await db.table(tableName).put(record);
  await enqueueSyncOperation({
    userId: record.user_id,
    tableName,
    recordId: record.id,
    operation: 'upsert',
    payload: record as unknown as Record<string, unknown>,
    baseVersion,
  });
  if (navigator.onLine) {
    void processSyncQueue(record.user_id);
  }
  return record;
}

async function deleteAndQueue(
  tableName: SyncTableName,
  userId: string,
  recordId: string,
  baseVersion: number
): Promise<void> {
  await db.table(tableName).delete(recordId);
  await enqueueSyncOperation({
    userId,
    tableName,
    recordId,
    operation: 'delete',
    payload: { id: recordId, user_id: userId },
    baseVersion,
  });
  if (navigator.onLine) {
    void processSyncQueue(userId);
  }
}

export async function upsertProfile(
  userId: string,
  input: { full_name: string; email: string; phone?: string | null }
): Promise<ProfileRecord> {
  const existing = await db.profiles.where('user_id').equals(userId).first();
  const now = new Date().toISOString();
  const baseVersion = existing?.version ?? 0;

  const record: ProfileRecord = {
    id: existing?.id ?? userId,
    user_id: userId,
    full_name: sanitizeText(input.full_name),
    email: sanitizeText(input.email),
    phone: sanitizeNullableText(input.phone),
    avatar_url: existing?.avatar_url ?? null,
    created_at: existing?.created_at ?? now,
    updated_at: now,
    version: baseVersion + 1,
  };

  return saveAndQueue('profiles', record, baseVersion);
}

export async function saveInternshipInformation(
  userId: string,
  input: {
    institution_name: string;
    course_of_study: string;
    company_name: string;
    start_date: string;
    end_date: string;
    location: string;
  }
): Promise<InternshipInformationRecord> {
  const existing = await db.internship_information
    .where('user_id')
    .equals(userId)
    .first();
  const now = new Date().toISOString();
  const baseVersion = existing?.version ?? 0;

  const record: InternshipInformationRecord = {
    id: existing?.id ?? crypto.randomUUID(),
    user_id: userId,
    institution_name: sanitizeText(input.institution_name),
    course_of_study: sanitizeText(input.course_of_study),
    company_name: sanitizeText(input.company_name),
    start_date: input.start_date,
    end_date: input.end_date,
    location: sanitizeText(input.location),
    created_at: existing?.created_at ?? now,
    updated_at: now,
    version: baseVersion + 1,
  };

  return saveAndQueue('internship_information', record, baseVersion);
}

export async function saveLogbookEntry(
  userId: string,
  internshipStartDate: string | null | undefined,
  input: {
    id?: string;
    entry_date: string;
    title: string;
    description: string;
    hours_spent?: number | null;
    ai_assisted?: boolean;
  }
): Promise<LogbookEntryRecord> {
  // Prevent accidental duplicate logbook records for the same date unless editing that exact record
  const duplicateOnDate = await db.logbook_entries
    .where('[user_id+entry_date]')
    .equals([userId, input.entry_date])
    .first();

  if (duplicateOnDate && duplicateOnDate.id !== input.id) {
    throw new Error(
      `A logbook entry already exists for ${input.entry_date}. Edit the existing entry instead.`
    );
  }

  const existing = input.id ? await db.logbook_entries.get(input.id) : undefined;
  const now = new Date().toISOString();
  const baseVersion = existing?.version ?? 0;

  const record: LogbookEntryRecord = {
    id: existing?.id ?? crypto.randomUUID(),
    user_id: userId,
    entry_date: input.entry_date,
    week_number: getWeekNumberForDate(internshipStartDate, input.entry_date),
    title: sanitizeText(input.title),
    description: sanitizeText(input.description),
    hours_spent: input.hours_spent ?? null,
    ai_assisted: input.ai_assisted ?? existing?.ai_assisted ?? false,
    created_at: existing?.created_at ?? now,
    updated_at: now,
    version: baseVersion + 1,
  };

  const saved = await saveAndQueue('logbook_entries', record, baseVersion);
  const attendance = await db.attendance_records
    .where('[user_id+attendance_date]')
    .equals([userId, input.entry_date])
    .first();
  if (!attendance || attendance.status !== 'present') {
    await saveAttendanceRecord(userId, {
      attendance_date: input.entry_date,
      status: 'present',
      notes: attendance?.notes ?? null,
    });
  }
  return saved;
}

export async function deleteLogbookEntry(
  userId: string,
  entryId: string
): Promise<void> {
  const existing = await db.logbook_entries.get(entryId);
  if (!existing || existing.user_id !== userId) return;
  await deleteAndQueue('logbook_entries', userId, entryId, existing.version);
}

export async function saveAttendanceRecord(
  userId: string,
  input: {
    id?: string;
    attendance_date: string;
    status: AttendanceStatus;
    notes?: string | null;
  }
): Promise<AttendanceRecord> {
  const existingByDate = await db.attendance_records
    .where('[user_id+attendance_date]')
    .equals([userId, input.attendance_date])
    .first();

  const existing = input.id
    ? await db.attendance_records.get(input.id)
    : existingByDate;

  if (existingByDate && existing && existingByDate.id !== existing.id) {
    throw new Error(`Attendance for ${input.attendance_date} already exists.`);
  }

  const now = new Date().toISOString();
  const baseVersion = existing?.version ?? 0;

  const record: AttendanceRecord = {
    id: existing?.id ?? crypto.randomUUID(),
    user_id: userId,
    attendance_date: input.attendance_date,
    status: input.status,
    notes: sanitizeNullableText(input.notes),
    created_at: existing?.created_at ?? now,
    updated_at: now,
    version: baseVersion + 1,
  };

  return saveAndQueue('attendance_records', record, baseVersion);
}

export async function deleteAttendanceRecord(
  userId: string,
  recordId: string
): Promise<void> {
  const existing = await db.attendance_records.get(recordId);
  if (!existing || existing.user_id !== userId) return;
  await deleteAndQueue('attendance_records', userId, recordId, existing.version);
}

export async function saveTask(
  userId: string,
  input: {
    id?: string;
    title: string;
    description?: string | null;
    due_date?: string | null;
    due_time?: string | null;
    priority: TaskPriority;
    completed?: boolean;
  }
): Promise<TaskRecord> {
  const existing = input.id ? await db.tasks.get(input.id) : undefined;
  const now = new Date().toISOString();
  const baseVersion = existing?.version ?? 0;
  const completed = input.completed ?? existing?.completed ?? false;

  const record: TaskRecord = {
    id: existing?.id ?? crypto.randomUUID(),
    user_id: userId,
    title: sanitizeText(input.title),
    description: sanitizeNullableText(input.description),
    due_date: sanitizeNullableText(input.due_date),
    due_time: sanitizeNullableText(input.due_time),
    priority: input.priority,
    completed,
    completed_at: completed ? existing?.completed_at ?? now : null,
    created_at: existing?.created_at ?? now,
    updated_at: now,
    version: baseVersion + 1,
  };

  return saveAndQueue('tasks', record, baseVersion);
}

export async function toggleTaskCompleted(
  userId: string,
  taskId: string
): Promise<TaskRecord | null> {
  const existing = await db.tasks.get(taskId);
  if (!existing || existing.user_id !== userId) return null;
  const now = new Date().toISOString();
  const nextCompleted = !existing.completed;

  const updated: TaskRecord = {
    ...existing,
    completed: nextCompleted,
    completed_at: nextCompleted ? now : null,
    updated_at: now,
    version: existing.version + 1,
  };

  return saveAndQueue('tasks', updated, existing.version);
}

export async function deleteTask(userId: string, taskId: string): Promise<void> {
  const existing = await db.tasks.get(taskId);
  if (!existing || existing.user_id !== userId) return;
  await deleteAndQueue('tasks', userId, taskId, existing.version);
}

export async function saveSupervisor(
  userId: string,
  input: {
    id?: string;
    supervisor_type: SupervisorType;
    full_name: string;
    organization: string;
    designation?: string | null;
    phone?: string | null;
    email?: string | null;
  }
): Promise<SupervisorRecord> {
  const existing = input.id ? await db.supervisors.get(input.id) : undefined;
  const now = new Date().toISOString();
  const baseVersion = existing?.version ?? 0;

  const record: SupervisorRecord = {
    id: existing?.id ?? crypto.randomUUID(),
    user_id: userId,
    supervisor_type: input.supervisor_type,
    full_name: sanitizeText(input.full_name),
    organization: sanitizeText(input.organization),
    designation: sanitizeNullableText(input.designation),
    phone: sanitizeNullableText(input.phone),
    email: sanitizeNullableText(input.email),
    created_at: existing?.created_at ?? now,
    updated_at: now,
    version: baseVersion + 1,
  };

  return saveAndQueue('supervisors', record, baseVersion);
}

export async function deleteSupervisor(
  userId: string,
  supervisorId: string
): Promise<void> {
  const existing = await db.supervisors.get(supervisorId);
  if (!existing || existing.user_id !== userId) return;
  await deleteAndQueue('supervisors', userId, supervisorId, existing.version);
}

export async function saveReport(
  userId: string,
  input: {
    id?: string;
    report_type: ReportType;
    title: string;
    period_label: string;
    period_start?: string | null;
    period_end?: string | null;
    content: string;
    status: ReportStatus;
    ai_assisted?: boolean;
  }
): Promise<ReportRecord> {
  const existing = input.id ? await db.reports.get(input.id) : undefined;
  const now = new Date().toISOString();
  const baseVersion = existing?.version ?? 0;

  const record: ReportRecord = {
    id: existing?.id ?? crypto.randomUUID(),
    user_id: userId,
    report_type: input.report_type,
    title: sanitizeText(input.title),
    period_label: sanitizeText(input.period_label),
    period_start: sanitizeNullableText(input.period_start),
    period_end: sanitizeNullableText(input.period_end),
    content: sanitizeText(input.content),
    status: input.status,
    ai_assisted: input.ai_assisted ?? existing?.ai_assisted ?? false,
    created_at: existing?.created_at ?? now,
    updated_at: now,
    version: baseVersion + 1,
  };

  return saveAndQueue('reports', record, baseVersion);
}

export async function deleteReport(userId: string, reportId: string): Promise<void> {
  const existing = await db.reports.get(reportId);
  if (!existing || existing.user_id !== userId) return;
  await deleteAndQueue('reports', userId, reportId, existing.version);
}

export async function saveUserPreferences(
  userId: string,
  patch: Partial<
    Pick<
      UserPreferencesRecord,
      | 'theme'
      | 'notify_task_deadlines'
      | 'notify_overdue_tasks'
      | 'notify_attendance_reminders'
      | 'notify_milestones'
      | 'browser_notifications_enabled'
    >
  >
): Promise<UserPreferencesRecord> {
  const existing = await db.user_preferences
    .where('user_id')
    .equals(userId)
    .first();
  const now = new Date().toISOString();
  const baseVersion = existing?.version ?? 0;

  const record: UserPreferencesRecord = {
    id: existing?.id ?? userId,
    user_id: userId,
    theme: patch.theme ?? existing?.theme ?? 'light',
    notify_task_deadlines:
      patch.notify_task_deadlines ?? existing?.notify_task_deadlines ?? true,
    notify_overdue_tasks:
      patch.notify_overdue_tasks ?? existing?.notify_overdue_tasks ?? true,
    notify_attendance_reminders:
      patch.notify_attendance_reminders ??
      existing?.notify_attendance_reminders ??
      true,
    notify_milestones:
      patch.notify_milestones ?? existing?.notify_milestones ?? true,
    browser_notifications_enabled:
      patch.browser_notifications_enabled ??
      existing?.browser_notifications_enabled ??
      false,
    created_at: existing?.created_at ?? now,
    updated_at: now,
    version: baseVersion + 1,
  };

  return saveAndQueue('user_preferences', record, baseVersion);
}

export async function createNotification(
  userId: string,
  input: {
    id?: string;
    title: string;
    message: string;
    category: NotificationRecord['category'];
    related_entity_id?: string | null;
  }
): Promise<NotificationRecord> {
  const existing = input.id ? await db.notifications.get(input.id) : undefined;
  const now = new Date().toISOString();
  const baseVersion = existing?.version ?? 0;

  const record: NotificationRecord = {
    id: existing?.id ?? input.id ?? crypto.randomUUID(),
    user_id: userId,
    title: sanitizeText(input.title),
    message: sanitizeText(input.message),
    category: input.category,
    related_entity_id: input.related_entity_id ?? null,
    is_read: existing?.is_read ?? false,
    created_at: existing?.created_at ?? now,
    updated_at: now,
    version: baseVersion + 1,
  };

  return saveAndQueue('notifications', record, baseVersion);
}

export async function markNotificationRead(
  userId: string,
  notificationId: string
): Promise<void> {
  const existing = await db.notifications.get(notificationId);
  if (!existing || existing.user_id !== userId || existing.is_read) return;

  const updated: NotificationRecord = {
    ...existing,
    is_read: true,
    updated_at: new Date().toISOString(),
    version: existing.version + 1,
  };

  await saveAndQueue('notifications', updated, existing.version);
}
