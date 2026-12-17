export type AttendanceStatus = 'present' | 'absent' | 'leave';
export type TaskPriority = 'low' | 'medium' | 'high';
export type SupervisorType = 'industrial' | 'school';
export type ReportType = 'weekly' | 'monthly' | 'final';
export type ReportStatus = 'draft' | 'ready';
export type DocumentCategory = 'siwes_docs' | 'reports' | 'letters' | 'others';
export type ThemeMode = 'light' | 'dark';

export interface BaseOwnedRecord {
  id: string;
  user_id: string;
  created_at: string;
  updated_at: string;
  version: number;
}

export interface ProfileRecord extends BaseOwnedRecord {
  full_name: string;
  email: string;
  phone: string | null;
  avatar_url: string | null;
}

export interface InternshipInformationRecord extends BaseOwnedRecord {
  institution_name: string;
  course_of_study: string;
  company_name: string;
  start_date: string; // YYYY-MM-DD
  end_date: string; // YYYY-MM-DD
  location: string;
}

export interface SupervisorRecord extends BaseOwnedRecord {
  supervisor_type: SupervisorType;
  full_name: string;
  organization: string;
  designation: string | null;
  phone: string | null;
  email: string | null;
}

export interface LogbookEntryRecord extends BaseOwnedRecord {
  entry_date: string; // YYYY-MM-DD
  week_number: number;
  title: string;
  description: string;
  hours_spent: number | null;
  ai_assisted: boolean;
}

export interface AttendanceRecord extends BaseOwnedRecord {
  attendance_date: string; // YYYY-MM-DD
  status: AttendanceStatus;
  notes: string | null;
}

export interface TaskRecord extends BaseOwnedRecord {
  title: string;
  description: string | null;
  due_date: string | null; // YYYY-MM-DD
  due_time: string | null; // HH:mm
  priority: TaskPriority;
  completed: boolean;
  completed_at: string | null;
}

export interface ReportRecord extends BaseOwnedRecord {
  report_type: ReportType;
  title: string;
  period_label: string;
  period_start: string | null; // YYYY-MM-DD
  period_end: string | null; // YYYY-MM-DD
  content: string;
  status: ReportStatus;
  ai_assisted: boolean;
}

export interface DocumentRecord extends BaseOwnedRecord {
  title: string;
  category: DocumentCategory;
  file_name: string;
  mime_type: 'application/pdf' | 'image/jpeg' | 'image/png' | 'image/webp';
  file_size: number;
  storage_path: string;
}

export interface NotificationRecord extends BaseOwnedRecord {
  title: string;
  message: string;
  category: 'task' | 'attendance' | 'milestone' | 'sync';
  related_entity_id: string | null;
  is_read: boolean;
}

export interface UserPreferencesRecord extends BaseOwnedRecord {
  theme: ThemeMode;
  notify_task_deadlines: boolean;
  notify_overdue_tasks: boolean;
  notify_attendance_reminders: boolean;
  notify_milestones: boolean;
  browser_notifications_enabled: boolean;
}