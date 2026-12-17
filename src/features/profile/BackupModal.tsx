import { useRef, useState } from 'react';
import { AlertTriangle, Download, RefreshCw, Upload } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { useAuth } from '@/features/auth/AuthContext';
import { useOfflineSync } from '@/hooks/useOfflineSync';
import { exportUserBackup, restoreUserBackup } from '@/services/backupService';
import { resolveSyncConflict } from '@/services/syncService';

interface BackupModalProps {
  open: boolean;
  onClose: () => void;
}

export function BackupModal({ open, onClose }: BackupModalProps) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const { pendingCount, conflicts, isOnline, isSyncing, triggerSync } =
    useOfflineSync(user?.id);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [busy, setBusy] = useState(false);

  const handleExport = async () => {
    if (!user) return;
    setBusy(true);
    try {
      const bundle = await exportUserBackup(user.id);
      const blob = new Blob([JSON.stringify(bundle, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `internhub_backup_${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('Backup JSON downloaded.', 'success');
    } catch {
      showToast('Unable to export backup.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleRestoreFile = async (file: File | undefined) => {
    if (!user || !file) return;
    setBusy(true);
    try {
      const text = await file.text();
      const result = await restoreUserBackup(user.id, text);
      showToast(
        `Restored ${result.restoredCount} records into your account.`,
        'success'
      );
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Unable to restore backup file.',
        'error'
      );
    } finally {
      setBusy(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Data Backup & Sync"
      subtitle="Export, restore, and manage offline synchronization."
      maxWidthClass="max-w-lg"
    >
      <div className="space-y-4">
        {/* Sync Status Summary */}
        <Card className="space-y-3 bg-[var(--ih-surface-muted)]">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-bold text-[var(--ih-text)]">
                Synchronization Status
              </p>
              <p className="text-xs text-[var(--ih-text-secondary)]">
                {isOnline ? 'Online' : 'Offline'} • {pendingCount} pending{' '}
                {pendingCount === 1 ? 'change' : 'changes'}
              </p>
            </div>
            <Button
              size="sm"
              variant="outline"
              disabled={!isOnline}
              loading={isSyncing}
              leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
              onClick={() => void triggerSync(true)}
            >
              Sync Now
            </Button>
          </div>
        </Card>

        {/* Conflict Resolution Panel */}
        {conflicts.length > 0 && (
          <div className="space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-bold text-[var(--ih-warning)]">
              <AlertTriangle className="h-4 w-4" />
              <span>Unresolved Sync Conflicts ({conflicts.length})</span>
            </div>
            {conflicts.map((conflict) => (
              <Card
                key={conflict.id}
                className="space-y-2.5 border-amber-500/40 bg-[var(--ih-warning-soft)]/30"
              >
                <p className="text-xs font-bold text-[var(--ih-text)]">
                  {conflict.table_name} • Record {conflict.record_id.slice(0, 8)}
                </p>
                <div className="grid grid-cols-1 gap-2 text-[11px] sm:grid-cols-2">
                  <div className="rounded-xl bg-[var(--ih-surface)] p-2.5">
                    <p className="font-bold text-[var(--ih-primary)]">
                      This Device (Offline Edit)
                    </p>
                    <p className="mt-1 line-clamp-3 text-[var(--ih-text-secondary)]">
                      {String(
                        conflict.local_record.title ??
                          conflict.local_record.status ??
                          conflict.local_record.company_name ??
                          conflict.local_record.updated_at
                      )}
                    </p>
                  </div>
                  <div className="rounded-xl bg-[var(--ih-surface)] p-2.5">
                    <p className="font-bold text-[var(--ih-text)]">
                      Cloud Version (Remote)
                    </p>
                    <p className="mt-1 line-clamp-3 text-[var(--ih-text-secondary)]">
                      {String(
                        conflict.remote_record.title ??
                          conflict.remote_record.status ??
                          conflict.remote_record.company_name ??
                          conflict.remote_record.updated_at
                      )}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    onClick={async () => {
                      if (!user) return;
                      await resolveSyncConflict(
                        user.id,
                        conflict.id,
                        'keep_local'
                      );
                      showToast('Kept local version and queued sync.', 'success');
                    }}
                  >
                    Keep Local Version
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={async () => {
                      if (!user) return;
                      await resolveSyncConflict(
                        user.id,
                        conflict.id,
                        'keep_remote'
                      );
                      showToast('Restored cloud version.', 'success');
                    }}
                  >
                    Keep Cloud Version
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}

        {/* Export & Restore Actions */}
        <div className="space-y-2.5">
          <Button
            fullWidth
            loading={busy}
            leftIcon={<Download className="h-4 w-4" />}
            onClick={() => void handleExport()}
          >
            Export Full Backup (JSON)
          </Button>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => void handleRestoreFile(e.target.files?.[0])}
          />
          <Button
            fullWidth
            variant="outline"
            loading={busy}
            leftIcon={<Upload className="h-4 w-4" />}
            onClick={() => fileInputRef.current?.click()}
          >
            Restore from Backup File
          </Button>
        </div>
      </div>
    </Modal>
  );
}