import { describe, expect, it } from 'vitest';
import {
  internshipInfoSchema,
  validateDocumentFile,
} from '@/utils/validation';
import { sanitizeFileName } from '@/utils/sanitize';

describe('Validation & Upload Security', () => {
  it('rejects internship end_date earlier than start_date', () => {
    const result = internshipInfoSchema.safeParse({
      institution_name: 'University of Lagos',
      course_of_study: 'Computer Science',
      company_name: 'Acme Systems',
      start_date: '2026-05-10',
      end_date: '2026-04-01',
      location: 'Lagos',
    });

    expect(result.success).toBe(false);
  });

  it('rejects DOCX files regardless of extension', async () => {
    const docxFile = new File(['PK\x03\x04fake-docx'], 'report.docx', {
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    });

    const validation = await validateDocumentFile(docxFile);
    expect(validation.valid).toBe(false);
    expect(validation.error).toContain('DOCX');
  });

  it('rejects spoofed .pdf file whose magic bytes are plain text', async () => {
    const fakePdf = new File(['Hello, not a PDF'], 'spoofed.pdf', {
      type: 'application/pdf',
    });

    const validation = await validateDocumentFile(fakePdf);
    expect(validation.valid).toBe(false);
  });

  it('accepts genuine PDF magic bytes', async () => {
    const realPdf = new File(['%PDF-1.7\n%...'], 'placement_letter.pdf', {
      type: 'application/pdf',
    });

    const validation = await validateDocumentFile(realPdf);
    expect(validation.valid).toBe(true);
    expect(validation.detectedMime).toBe('application/pdf');
  });

  it('strips path traversal characters from filenames', () => {
    expect(sanitizeFileName('../../etc/passwd')).toBe('passwd');
    expect(sanitizeFileName('folder\\..\\letter.pdf')).toBe('letter.pdf');
  });
});