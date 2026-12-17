import { jsPDF } from 'jspdf';
import type {
  InternshipInformationRecord,
  ProfileRecord,
  ReportRecord,
} from '@/types/database';
import { formatDisplayDate } from '@/utils/internship';

export function exportReportToPdf(params: {
  report: ReportRecord;
  profile: ProfileRecord | null;
  internship: InternshipInformationRecord | null;
}): void {
  const { report, profile, internship } = params;
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 48;
  const contentWidth = pageWidth - margin * 2;
  let y = 52;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - 54) {
      doc.addPage();
      y = 52;
    }
  };

  // Royal-blue header bar
  doc.setFillColor(22, 63, 158);
  doc.rect(0, 0, pageWidth, 84, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('InternHub — Internship Report', margin, 38);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(
    `${report.report_type.toUpperCase()} REPORT  |  ${report.period_label}`,
    margin,
    58
  );

  y = 110;
  doc.setTextColor(15, 29, 59);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  const titleLines = doc.splitTextToSize(report.title, contentWidth);
  doc.text(titleLines, margin, y);
  y += titleLines.length * 20 + 8;

  // Student & Internship metadata block (only real saved fields)
  const metaRows: Array<[string, string]> = [
    ['Student Name', profile?.full_name || 'Not provided — update Profile'],
    ['Email', profile?.email || 'Not provided'],
    ['Institution', internship?.institution_name || 'Not provided — update Internship Info'],
    ['Course of Study', internship?.course_of_study || 'Not provided'],
    ['Organization', internship?.company_name || 'Not provided'],
    ['Location', internship?.location || 'Not provided'],
    [
      'Internship Period',
      internship?.start_date && internship?.end_date
        ? `${formatDisplayDate(internship.start_date)} – ${formatDisplayDate(internship.end_date)}`
        : 'Not provided',
    ],
    ['Report Period', report.period_label],
    ['Status', report.status === 'ready' ? 'Ready' : 'Draft'],
  ];

  doc.setDrawColor(226, 232, 245);
  doc.setFillColor(248, 250, 255);
  const metaBoxHeight = metaRows.length * 18 + 20;
  doc.roundedRect(margin, y, contentWidth, metaBoxHeight, 6, 6, 'FD');
  y += 18;

  doc.setFontSize(9.5);
  for (const [label, value] of metaRows) {
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(91, 107, 140);
    doc.text(`${label}:`, margin + 12, y);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(15, 29, 59);
    const valLines = doc.splitTextToSize(value, contentWidth - 135);
    doc.text(valLines[0] ?? value, margin + 125, y);
    y += 18;
  }

  y += 16;

  if (report.ai_assisted) {
    ensureSpace(26);
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(9);
    doc.setTextColor(91, 107, 140);
    doc.text(
      'Note: Portions of this report were drafted with Gemini AI assistance and reviewed by the student.',
      margin,
      y
    );
    y += 18;
  }

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(15, 29, 59);

  const paragraphs = report.content.split(/\r?\n/);
  for (const rawParagraph of paragraphs) {
    const trimmed = rawParagraph.trim();
    if (!trimmed) {
      y += 10;
      continue;
    }

    const isHeading = trimmed.startsWith('#') || (trimmed.endsWith(':') && trimmed.length < 60);
    const cleanText = trimmed.replace(/^#+\s*/, '');

    if (isHeading) {
      ensureSpace(28);
      y += 6;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(22, 63, 158);
      const headingLines = doc.splitTextToSize(cleanText, contentWidth);
      doc.text(headingLines, margin, y);
      y += headingLines.length * 16 + 4;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(11);
      doc.setTextColor(15, 29, 59);
    } else {
      const lines = doc.splitTextToSize(cleanText, contentWidth);
      for (const line of lines) {
        ensureSpace(16);
        doc.text(line, margin, y);
        y += 15;
      }
      y += 4;
    }
  }

  const safeSlug = report.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '')
    .slice(0, 60);
  doc.save(`${safeSlug || 'internhub_report'}.pdf`);
}