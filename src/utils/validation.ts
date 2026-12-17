import { z } from 'zod';
import { isWeekendDate } from './internship';

export const MAX_DOCUMENT_BYTES = 10 * 1024 * 1024; // 10 MB

export const ALLOWED_DOCUMENT_MIMES = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
] as const;

export type SupportedDocumentMime = (typeof ALLOWED_DOCUMENT_MIMES)[number];

export const signUpSchema = z
  .object({
    full_name: z
      .string()
      .trim()
      .min(2, 'Enter your full name (at least 2 characters)')
      .max(100, 'Full name is too long'),
    email: z.string().trim().email('Enter a valid email address'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .max(128, 'Password is too long')
      .regex(/[A-Za-z]/, 'Password must include at least one letter')
      .regex(/\d/, 'Password must include at least one number'),
    confirm_password: z.string(),
  })
  .refine((data) => data.password === data.confirm_password, {
    message: 'Passwords do not match',
    path: ['confirm_password'],
  });

export const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(1, 'Enter your password'),
  rememberMe: z.boolean().default(true),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
});

export const resetPasswordSchema = z
  .object({
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .max(128, 'Password is too long')
      .regex(/[A-Za-z]/, 'Password must include at least one letter')
      .regex(/\d/, 'Password must include at least one number'),
    confirm_password: z.string(),
  })
  .refine((data) => data.password === data.confirm_password, {
    message: 'Passwords do not match',
    path: ['confirm_password'],
  });

export const profileSchema = z.object({
  full_name: z
    .string()
    .trim()
    .min(2, 'Full name must be at least 2 characters')
    .max(100, 'Full name is too long'),
  phone: z
    .string()
    .trim()
    .max(25, 'Phone number is too long')
    .optional()
    .or(z.literal('')),
});

export const internshipInfoSchema = z
  .object({
    institution_name: z
      .string()
      .trim()
      .min(2, 'Institution name is required')
      .max(160, 'Institution name is too long'),
    course_of_study: z
      .string()
      .trim()
      .min(2, 'Course of study is required')
      .max(140, 'Course of study is too long'),
    company_name: z
      .string()
      .trim()
      .min(2, 'Company or organization name is required')
      .max(160, 'Company name is too long'),
    start_date: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Select a valid start date'),
    end_date: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Select a valid end date'),
    location: z
      .string()
      .trim()
      .min(2, 'Internship location is required')
      .max(160, 'Location is too long'),
  })
  .refine((data) => data.end_date >= data.start_date, {
    message: 'End date cannot be earlier than start date',
    path: ['end_date'],
  });

export const supervisorSchema = z.object({
  supervisor_type: z.enum(['industrial', 'school']),
  full_name: z
    .string()
    .trim()
    .min(2, 'Supervisor name is required')
    .max(120, 'Name is too long'),
  organization: z
    .string()
    .trim()
    .min(2, 'Organization or department is required')
    .max(160, 'Organization is too long'),
  designation: z.string().trim().max(120).optional().or(z.literal('')),
  phone: z.string().trim().max(30).optional().or(z.literal('')),
  email: z
    .string()
    .trim()
    .email('Enter a valid email address')
    .optional()
    .or(z.literal('')),
});

export const logbookEntrySchema = z.object({
  entry_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Select a valid working date')
    .refine((val) => !isWeekendDate(val), {
      message: 'Logbook entries apply to Monday–Friday working days',
    }),
  title: z
    .string()
    .trim()
    .min(3, 'Enter a concise activity title')
    .max(140, 'Activity title is too long'),
  description: z
    .string()
    .trim()
    .min(10, 'Describe the activities performed (at least 10 characters)')
    .max(5000, 'Description is too long'),
  hours_spent: z.coerce
    .number()
    .min(0.5, 'Hours must be at least 0.5')
    .max(24, 'Hours cannot exceed 24')
    .optional()
    .nullable(),
});

export const attendanceSchema = z.object({
  attendance_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Select a valid date')
    .refine((val) => !isWeekendDate(val), {
      message: 'Attendance can only be marked for Monday–Friday working days',
    }),
  status: z.enum(['present', 'absent', 'leave']),
  notes: z.string().trim().max(300).optional().or(z.literal('')),
});

export const taskSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, 'Task title is required')
    .max(160, 'Task title is too long'),
  description: z.string().trim().max(1500).optional().or(z.literal('')),
  due_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Select a valid deadline date')
    .optional()
    .or(z.literal('')),
  due_time: z
    .string()
    .regex(/^\d{2}:\d{2}$/, 'Enter a valid time')
    .optional()
    .or(z.literal('')),
  priority: z.enum(['low', 'medium', 'high']),
});

export const reportSchema = z.object({
  report_type: z.enum(['weekly', 'monthly', 'final']),
  title: z
    .string()
    .trim()
    .min(3, 'Report title is required')
    .max(160, 'Report title is too long'),
  period_label: z
    .string()
    .trim()
    .min(2, 'Report period label is required')
    .max(100, 'Period label is too long'),
  period_start: z.string().optional().or(z.literal('')),
  period_end: z.string().optional().or(z.literal('')),
  content: z
    .string()
    .trim()
    .min(20, 'Report content must be at least 20 characters')
    .max(40000, 'Report content exceeds maximum size'),
  status: z.enum(['draft', 'ready']),
});

export interface FileValidationResult {
  valid: boolean;
  error?: string;
  detectedMime?: SupportedDocumentMime;
}

/**
 * Inspects file magic bytes instead of trusting filename extensions or browser MIME labels alone.
 * Rejects DOCX/ZIP archives and any unsupported file formats.
 */
export async function validateDocumentFile(file: File): Promise<FileValidationResult> {
  if (file.size <= 0) {
    return { valid: false, error: 'The selected file is empty.' };
  }

  if (file.size > MAX_DOCUMENT_BYTES) {
    return {
      valid: false,
      error: 'File exceeds the 10 MB maximum upload limit.',
    };
  }

  const lowerName = file.name.toLowerCase();
  if (lowerName.endsWith('.docx') || lowerName.endsWith('.doc')) {
    return {
      valid: false,
      error: 'DOCX and DOC files are not supported. Upload a PDF or image (JPG, PNG, WebP).',
    };
  }

 const headerBlob = file.slice(0, 16);
const headerBuffer =
  typeof headerBlob.arrayBuffer === 'function'
    ? await headerBlob.arrayBuffer()
    : await new Promise<ArrayBuffer>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          if (reader.result instanceof ArrayBuffer) {
            resolve(reader.result);
          } else {
            reject(new TypeError('Could not read file header as an ArrayBuffer.'));
          }
        };
        reader.onerror = () => reject(reader.error);
        reader.readAsArrayBuffer(headerBlob);
      });
  const bytes = new Uint8Array(headerBuffer);

  // PDF: %PDF-
  if (
    bytes.length >= 5 &&
    bytes[0] === 0x25 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x44 &&
    bytes[3] === 0x46 &&
    bytes[4] === 0x2d
  ) {
    return { valid: true, detectedMime: 'application/pdf' };
  }

  // JPEG: FF D8 FF
  if (
    bytes.length >= 3 &&
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff
  ) {
    return { valid: true, detectedMime: 'image/jpeg' };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return { valid: true, detectedMime: 'image/png' };
  }

  // WebP: RIFF....WEBP
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return { valid: true, detectedMime: 'image/webp' };
  }

  return {
    valid: false,
    error:
      'Unsupported or invalid file content. Only genuine PDF, JPG, JPEG, PNG, and WebP files are allowed.',
  };
}