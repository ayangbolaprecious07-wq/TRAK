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

export type GeminiOperation =
  | 'improve_logbook'
  | 'generate_weekly_report'
  | 'generate_monthly_report'
  | 'generate_final_report'
  | 'grammar_improve'
  | 'explain_technical';

export type GrammarMode =
  | 'correct_grammar'
  | 'improve_clarity'
  | 'professional_tone'
  | 'simplify_technical'
  | 'expand_description';

export interface GeminiRequestPayload {
  operation: GeminiOperation;
  inputText?: string;
  grammarMode?: GrammarMode;
  weekNumber?: number;
  monthKey?: string; // YYYY-MM
  additionalContext?: string;
  entryIds?: string[];
}

export interface GeminiResponsePayload {
  content: string;
  model: string;
  aiAssisted: true;
  missingInfoNotices?: string[];
  disclaimer: string;
}

export interface InternHubBackupBundle {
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