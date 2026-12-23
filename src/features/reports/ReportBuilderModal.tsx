import { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Input, Select, Textarea } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { useAuth } from '@/features/auth/AuthContext';
import { saveReport } from '@/services/dataService';
import type {
  InternshipInformationRecord,
  LogbookEntryRecord,
  ReportRecord,
  ReportStatus,
  ReportType,
} from '@/types/database';
import {
  formatDisplayDate,
  formatMonthLabel,
  getWeekDateRange,
  groupLogbookByMonth,
} from '@/utils/internship';

interface ReportBuilderModalProps {
  open: boolean;
  onClose: () => void;
  editingReport: ReportRecord | null;
  entries: LogbookEntryRecord[];
  internship: InternshipInformationRecord | null;
}

export function ReportBuilderModal({
  open,
  onClose,
  editingReport,
  entries,
  internship,
}: ReportBuilderModalProps) {
  const { user, profile } = useAuth();
  const { showToast } = useToast();

  const [reportType, setReportType] = useState<ReportType>('weekly');
  const [selectedWeek, setSelectedWeek] = useState<number>(1);
  const [selectedMonth, setSelectedMonth] = useState<string>('');
  const [additionalContext, setAdditionalContext] = useState('');
  const [title, setTitle] = useState('');
  const [periodLabel, setPeriodLabel] = useState('');
  const [content, setContent] = useState('');
  const [status, setStatus] = useState<ReportStatus>('draft');
  const [missingNotices, setMissingNotices] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const monthKeys = useMemo(
    () => Object.keys(groupLogbookByMonth(entries)).sort((a, b) => b.localeCompare(a)),
    [entries]
  );

  const availableWeeks = useMemo(() => {
    const maxWeek = Math.max(
      4,
      entries.reduce((m, e) => Math.max(m, e.week_number), 1)
    );
    return Array.from({ length: maxWeek }, (_, i) => i + 1);
  }, [entries]);

  useEffect(() => {
    if (!open) return;
    setMissingNotices([]);
    if (editingReport) {
      setReportType(editingReport.report_type);
      setTitle(editingReport.title);
      setPeriodLabel(editingReport.period_label);
      setContent(editingReport.content);
      setStatus(editingReport.status);
      return;
    }

    setReportType('weekly');
    setSelectedWeek(1);
    setSelectedMonth(monthKeys[0] ?? '');
    setAdditionalContext('');
    setTitle('');
    setPeriodLabel('');
    setContent('');
    setStatus('draft');
  }, [open, editingReport, monthKeys]);

  const assembleManualDraft = () => {
    const notices: string[] = [];
    if (!internship) {
      notices.push('Internship Information is incomplete (Institution, Organization, Dates).');
    }

    if (reportType === 'weekly') {
      const range = getWeekDateRange(internship?.start_date, selectedWeek);
      const weekEntries = entries.filter(
        (e) => e.entry_date >= range.monday && e.entry_date <= range.friday
      );
      if (weekEntries.length === 0) {
        showToast(
          `No logbook entries exist for Week ${selectedWeek}. Add entries first.`,
          'error'
        );
        return;
      }

      setTitle(`Weekly Report — Week ${selectedWeek}`);
      setPeriodLabel(
        `Week ${selectedWeek} (${formatDisplayDate(range.monday)} – ${formatDisplayDate(range.friday)})`
      );
      const body = [
        `# Weekly Overview`,
        `Summary of recorded activities for Week ${selectedWeek}.`,
        '',
        `# Activities Performed`,
        ...weekEntries.map(
          (e) =>
            `- ${formatDisplayDate(e.entry_date)} — ${e.title}: ${e.description}`
        ),
        '',
        `# Technical Knowledge & Skills Developed`,
        additionalContext.trim() ||
          '[Review and add technical lessons or tools practiced this week]',
        '',
        `# Conclusion`,
        '[Summarize weekly progress based on your completed work]',
      ].join('\n');
      setContent(body);
      setMissingNotices(notices);
      return;
    }

    if (reportType === 'monthly') {
      const targetMonth = selectedMonth || monthKeys[0];
      if (!targetMonth) {
        showToast('No monthly logbook entries exist yet.', 'error');
        return;
      }
      const monthEntries = entries.filter((e) =>
        e.entry_date.startsWith(targetMonth)
      );
      const monthText = formatMonthLabel(targetMonth);
      setTitle(`Monthly Report — ${monthText}`);
      setPeriodLabel(monthText);
      setContent(
        [
          `# Monthly Overview — ${monthText}`,
          `Compiled from ${monthEntries.length} recorded logbook entries.`,
          '',
          `# Activities Performed`,
          ...monthEntries.map(
            (e) =>
              `- ${formatDisplayDate(e.entry_date)} — ${e.title}: ${e.description}`
          ),
          '',
          `# Skills & Key Takeaways`,
          additionalContext.trim() || '[Add monthly reflections and skills developed]',
        ].join('\n')
      );
      setMissingNotices(notices);
      return;
    }

    // Final report manual assembly
    if (entries.length === 0) {
      showToast('Record logbook entries before compiling a final report.', 'error');
      return;
    }
    setTitle('Final Internship Report');
    setPeriodLabel(
      internship
        ? `${formatDisplayDate(internship.start_date)} – ${formatDisplayDate(internship.end_date)}`
        : 'Full Internship Period'
    );
    setContent(
      [
        `# Introduction`,
        `Student: ${profile?.full_name || '[Missing Student Name]'}`,
        `Institution: ${internship?.institution_name || '[Missing Institution]'}`,
        `Course of Study: ${internship?.course_of_study || '[Missing Course]'}`,
        '',
        `# Organization Background`,
        `Organization: ${internship?.company_name || '[Missing Organization]'} (${internship?.location || '[Missing Location]'}).`,
        additionalContext.trim() ||
          '[Provide factual background about your department and role]',
        '',
        `# Activities Performed`,
        ...entries.map(
          (e) =>
            `- ${formatDisplayDate(e.entry_date)} (Week ${e.week_number}) — ${e.title}: ${e.description}`
        ),
        '',
        `# Challenges, Solutions & Conclusion`,
        '[Document challenges encountered, solutions applied, and recommendations]',
      ].join('\n')
    );
    setMissingNotices(notices);
  };

  const handleSave = async () => {
    if (!user) return;
    if (!title.trim() || !periodLabel.trim() || content.trim().length < 20) {
      showToast(
        'Enter a report title, period label, and at least 20 characters of content.',
        'error'
      );
      return;
    }

    setSaving(true);
    try {
      await saveReport(user.id, {
        id: editingReport?.id,
        report_type: reportType,
        title,
        period_label: periodLabel,
        content,
        status,
      });
      showToast('Report saved.', 'success');
      onClose();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Unable to save report.',
        'error'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingReport ? 'Edit Report Draft' : 'Create Internship Report'}
      subtitle="Compile real saved records into an editable draft."
      maxWidthClass="max-w-2xl"
    >
      <div className="space-y-4">
        {!editingReport && (
          <div className="space-y-3 rounded-2xl border border-[var(--ih-border)] bg-[var(--ih-surface-muted)] p-3.5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Select
                label="Report Category"
                value={reportType}
                onChange={(e) => setReportType(e.target.value as ReportType)}
              >
                <option value="weekly">Weekly Report</option>
                <option value="monthly">Monthly Report</option>
                <option value="final">Final Internship Report</option>
              </Select>

              {reportType === 'weekly' && (
                <Select
                  label="Select Week"
                  value={selectedWeek}
                  onChange={(e) => setSelectedWeek(Number(e.target.value))}
                >
                  {availableWeeks.map((w) => (
                    <option key={w} value={w}>
                      Week {w}
                    </option>
                  ))}
                </Select>
              )}

              {reportType === 'monthly' && (
                <Select
                  label="Select Month"
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                >
                  {monthKeys.length === 0 ? (
                    <option value="">No months recorded yet</option>
                  ) : (
                    monthKeys.map((m) => (
                      <option key={m} value={m}>
                        {formatMonthLabel(m)}
                      </option>
                    ))
                  )}
                </Select>
              )}
            </div>

            <Textarea
              label="Challenges / Additional Factual Notes (optional)"
              rows={2}
              value={additionalContext}
              onChange={(e) => setAdditionalContext(e.target.value)}
            />

            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={assembleManualDraft}
              >
                Build from Records
              </Button>
            </div>
          </div>
        )}

        {missingNotices.length > 0 && (
          <div className="rounded-2xl border border-amber-500/30 bg-[var(--ih-warning-soft)] p-3 text-xs text-[var(--ih-warning)]">
            <p className="font-bold">Missing Information Identified:</p>
            <ul className="mt-1 list-disc pl-4">
              {missingNotices.map((n, i) => (
                <li key={i}>{n}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Input
            label="Report Title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <Input
            label="Report Period"
            value={periodLabel}
            onChange={(e) => setPeriodLabel(e.target.value)}
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--ih-text-secondary)]">
              Report Content (Editable Draft)
            </span>
          </div>
          <Textarea
            label=""
            rows={10}
            value={content}
            onChange={(e) => setContent(e.target.value)}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--ih-border)] pt-3">
          <Select
            label="Draft Status"
            value={status}
            onChange={(e) => setStatus(e.target.value as ReportStatus)}
          >
            <option value="draft">Draft (In Progress)</option>
            <option value="ready">Ready for Export</option>
          </Select>

          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button loading={saving} onClick={() => void handleSave()}>
              Save Report
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  );
}