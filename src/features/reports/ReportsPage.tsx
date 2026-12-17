import { useMemo, useState } from 'react';
import {
  Download,
  FileBarChart2,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { useToast } from '@/components/ui/Toast';
import { useAuth } from '@/features/auth/AuthContext';
import { db } from '@/lib/dexie';
import { deleteReport } from '@/services/dataService';
import { exportReportToPdf } from '@/services/pdfService';
import type { ReportRecord, ReportType } from '@/types/database';
import { formatDisplayDate } from '@/utils/internship';
import { ReportBuilderModal } from './ReportBuilderModal';

type ReportFilter = 'all' | ReportType;

export function ReportsPage() {
  const { user, profile } = useAuth();
  const { showToast } = useToast();
  const [filter, setFilter] = useState<ReportFilter>('all');
  const [builderOpen, setBuilderOpen] = useState(false);
  const [editingReport, setEditingReport] = useState<ReportRecord | null>(null);
  const [deletingReport, setDeletingReport] = useState<ReportRecord | null>(
    null
  );

  const reports = useLiveQuery(
    async () => {
      if (!user) return [];
      const rows = await db.reports.where('user_id').equals(user.id).toArray();
      return rows.sort((a, b) => b.updated_at.localeCompare(a.updated_at));
    },
    [user?.id],
    []
  );

  const entries = useLiveQuery(
    async () => {
      if (!user) return [];
      return db.logbook_entries.where('user_id').equals(user.id).toArray();
    },
    [user?.id],
    []
  );

  const internship = useLiveQuery(
    async () => {
      if (!user) return null;
      return (
        (await db.internship_information
          .where('user_id')
          .equals(user.id)
          .first()) ?? null
      );
    },
    [user?.id],
    null
  );

  const filteredReports = useMemo(() => {
    if (filter === 'all') return reports;
    return reports.filter((r) => r.report_type === filter);
  }, [reports, filter]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-4 gap-1.5 rounded-2xl border border-[var(--ih-border)] bg-[var(--ih-surface)] p-1.5">
        {(
          [
            { key: 'all', label: 'All' },
            { key: 'weekly', label: 'Weekly' },
            { key: 'monthly', label: 'Monthly' },
            { key: 'final', label: 'Final' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setFilter(tab.key)}
            className={`min-h-9 rounded-xl text-xs font-bold transition-colors ${
              filter === tab.key
                ? 'bg-[var(--ih-primary)] text-white shadow-sm'
                : 'text-[var(--ih-text-secondary)]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {filteredReports.length === 0 ? (
        <EmptyState
          icon={<FileBarChart2 className="h-5 w-5" />}
          title="No reports available yet"
          description="Generate editable Weekly, Monthly, or Final Internship Reports from your saved logbook entries and export them as PDFs."
          action={
            <Button
              size="sm"
              leftIcon={<Plus className="h-4 w-4" />}
              onClick={() => {
                setEditingReport(null);
                setBuilderOpen(true);
              }}
            >
              Create Report
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {filteredReports.map((report) => (
            <Card key={report.id} className="space-y-2.5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-sm font-bold text-[var(--ih-text)]">
                      {report.title}
                    </h2>
                    <Badge
                      variant={
                        report.status === 'ready' ? 'success' : 'warning'
                      }
                    >
                      {report.status === 'ready' ? 'Ready' : 'Draft'}
                    </Badge>
                    {report.ai_assisted && (
                      <Badge variant="primary">
                        <Sparkles className="h-3 w-3" />
                        AI-Assisted
                      </Badge>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-[var(--ih-text-secondary)]">
                    {report.period_label} • Updated{' '}
                    {formatDisplayDate(report.updated_at.slice(0, 10))}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[var(--ih-border)] pt-2.5">
                <Button
                  size="sm"
                  variant="outline"
                  leftIcon={<Download className="h-3.5 w-3.5" />}
                  onClick={() => {
                    exportReportToPdf({ report, profile, internship });
                    showToast('PDF report downloaded.', 'success');
                  }}
                >
                  Export PDF
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  leftIcon={<Pencil className="h-3.5 w-3.5" />}
                  onClick={() => {
                    setEditingReport(report);
                    setBuilderOpen(true);
                  }}
                >
                  Edit
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  leftIcon={
                    <Trash2 className="h-3.5 w-3.5 text-[var(--ih-danger)]" />
                  }
                  onClick={() => setDeletingReport(report)}
                >
                  <span className="text-[var(--ih-danger)]">Delete</span>
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Button
        fullWidth
        size="lg"
        leftIcon={<Plus className="h-4 w-4" />}
        onClick={() => {
          setEditingReport(null);
          setBuilderOpen(true);
        }}
      >
        Create Report
      </Button>

      <ReportBuilderModal
        open={builderOpen}
        onClose={() => setBuilderOpen(false)}
        editingReport={editingReport}
        entries={entries}
        internship={internship}
      />

      <ConfirmDialog
        open={Boolean(deletingReport)}
        title="Delete Report"
        description={
          deletingReport
            ? `Permanently delete "${deletingReport.title}"?`
            : ''
        }
        onClose={() => setDeletingReport(null)}
        onConfirm={async () => {
          if (!user || !deletingReport) return;
          await deleteReport(user.id, deletingReport.id);
          showToast('Report deleted.', 'success');
          setDeletingReport(null);
        }}
      />
    </div>
  );
}