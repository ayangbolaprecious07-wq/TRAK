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
} from './database';

export type SyncTableName =
  | 'profiles'
  | 'internship_information'
  | 'supervisors'
  | 'logbook_entries'
  | 'attendance_records'
  | 'tasks'
  | 'reports'
  | 'notifications'
  | 'user_preferences';

export type SyncOperationType = 'upsert' | 'delete';

export interface SyncQueueItem {
  id: string;
  user_id: string;
  table_name: SyncTableName;
  record_id: string;
  operation: SyncOperationType;
  payload: Record<string, unknown>;
  base_version: number;
  created_at: string;
  attempts: number;
  last_error: string | null;
  next_retry_at: string | null;
}

export interface SyncConflictItem {
  id: string;
  user_id: string;
  table_name: SyncTableName;
  record_id: string;
  local_record: Record<string, unknown>;
  remote_record: Record<string, unknown>;
  detected_at: string;
}

export interface CachedDocumentBlob {
  id: string; // matches DocumentRecord.id
  user_id: string;
  file_name: string;
  mime_type: string;
  blob: Blob;
  cached_at: string;
}

export type SyncStatusState = 'idle' | 'syncing' | 'error' | 'conflict' | 'offline';

export interface TRAKBackupBundle {
  schemaVersion: 1;
  exportedAt: string;
  userId: string;
  profile: ProfileRecord | null;
  internshipInformation: InternshipInformationRecord | null;
  supervisors: SupervisorRecord[];
  logbookEntries: LogbookEntryRecord[];
  attendanceRecords: AttendanceRecord[];
  tasks: TaskRecord[];
  reports: ReportRecord[];
  documentsMetadata: DocumentRecord[];
  preferences: UserPreferencesRecord | null;
  notifications: NotificationRecord[];
}
