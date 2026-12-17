import Dexie, { type Table } from 'dexie';
import type {
  AttendanceRecord,
  DocumentRecord,
  InternshipInformationRecord,
  LogbookEntryRecord,
  NotificationRecord,
  ProfileRecord,
  ReportRecord,
  SupervisorRecord,
  TaskRecord,
  UserPreferencesRecord,
} from '@/types/database';
import type {
  CachedDocumentBlob,
  SyncConflictItem,
  SyncQueueItem,
} from '@/types/app';

export class InternHubDatabase extends Dexie {
  profiles!: Table<ProfileRecord, string>;
  internship_information!: Table<InternshipInformationRecord, string>;
  supervisors!: Table<SupervisorRecord, string>;
  logbook_entries!: Table<LogbookEntryRecord, string>;
  attendance_records!: Table<AttendanceRecord, string>;
  tasks!: Table<TaskRecord, string>;
  reports!: Table<ReportRecord, string>;
  documents!: Table<DocumentRecord, string>;
  notifications!: Table<NotificationRecord, string>;
  user_preferences!: Table<UserPreferencesRecord, string>;
  sync_queue!: Table<SyncQueueItem, string>;
  sync_conflicts!: Table<SyncConflictItem, string>;
  document_blobs!: Table<CachedDocumentBlob, string>;

  constructor() {
    super('internhub_local_db');
    this.version(1).stores({
      profiles: 'id, user_id',
      internship_information: 'id, user_id',
      supervisors: 'id, user_id, supervisor_type',
      logbook_entries: 'id, user_id, entry_date, week_number, [user_id+entry_date]',
      attendance_records: 'id, user_id, attendance_date, [user_id+attendance_date]',
      tasks: 'id, user_id, due_date, completed, priority',
      reports: 'id, user_id, report_type, created_at',
      documents: 'id, user_id, category, created_at',
      notifications: 'id, user_id, is_read, created_at',
      user_preferences: 'id, user_id',
      sync_queue: 'id, user_id, table_name, record_id, created_at',
      sync_conflicts: 'id, user_id, table_name, record_id, detected_at',
      document_blobs: 'id, user_id, cached_at',
    });
  }
}

export const db = new InternHubDatabase();

/**
 * Removes all records belonging to other accounts when switching users,
 * or clears a user's local records during explicit sign-out.
 */
export async function clearUserLocalData(userId?: string): Promise<void> {
  await db.transaction(
    'rw',
    [
      db.profiles,
      db.internship_information,
      db.supervisors,
      db.logbook_entries,
      db.attendance_records,
      db.tasks,
      db.reports,
      db.documents,
      db.notifications,
      db.user_preferences,
      db.sync_queue,
      db.sync_conflicts,
      db.document_blobs,
    ],
    async () => {
      if (!userId) {
        await Promise.all(db.tables.map((table) => table.clear()));
        return;
      }

      await Promise.all([
        db.profiles.where('user_id').equals(userId).delete(),
        db.internship_information.where('user_id').equals(userId).delete(),
        db.supervisors.where('user_id').equals(userId).delete(),
        db.logbook_entries.where('user_id').equals(userId).delete(),
        db.attendance_records.where('user_id').equals(userId).delete(),
        db.tasks.where('user_id').equals(userId).delete(),
        db.reports.where('user_id').equals(userId).delete(),
        db.documents.where('user_id').equals(userId).delete(),
        db.notifications.where('user_id').equals(userId).delete(),
        db.user_preferences.where('user_id').equals(userId).delete(),
        db.sync_queue.where('user_id').equals(userId).delete(),
        db.sync_conflicts.where('user_id').equals(userId).delete(),
        db.document_blobs.where('user_id').equals(userId).delete(),
      ]);
    }
  );
}

/**
 * Purges any stale records belonging to a different userId before hydrating a new session.
 */
export async function enforceUserIsolation(activeUserId: string): Promise<void> {
  await db.transaction('rw', db.tables, async () => {
    for (const table of db.tables) {
      const foreignKeys = await table
        .filter((row: { user_id?: string }) => row.user_id !== activeUserId)
        .primaryKeys();
      if (foreignKeys.length > 0) {
        await table.bulkDelete(foreignKeys);
      }
    }
  });
}