import { AlertTriangle, CloudOff, RefreshCw } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { SyncStatusState } from '@/types/app';

interface OfflineBannerProps {
  status: SyncStatusState;
  pendingCount: number;
  conflictCount: number;
  onSyncNow: () => void;
}

export function OfflineBanner({
  status,
  pendingCount,
  conflictCount,
  onSyncNow,
}: OfflineBannerProps) {
  if (status === 'idle' && pendingCount === 0 && conflictCount === 0) {
    return null;
  }

  if (conflictCount > 0) {
    return (
      <div className="mb-3 flex items-center justify-between gap-3 rounded-2xl border border-amber-500/30 bg-[var(--ih-warning-soft)] px-3.5 py-2.5 text-xs text-[var(--ih-warning)]">
        <div className="flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span className="font-medium">
            {conflictCount} sync {conflictCount === 1 ? 'conflict needs' : 'conflicts need'} review.
          </span>
        </div>
        <Link
          to="/profile"
          className="shrink-0 font-bold underline underline-offset-2"
        >
          Resolve
        </Link>
      </div>
    );
  }

  if (status === 'offline') {
    return (
      <div className="mb-3 flex items-center justify-between gap-2 rounded-2xl border border-[var(--ih-border)] bg-[var(--ih-surface-muted)] px-3.5 py-2 text-xs text-[var(--ih-text-secondary)]">
        <div className="flex items-center gap-2">
          <CloudOff className="h-4 w-4 shrink-0 text-[var(--ih-warning)]" />
          <span>
            Offline mode — changes are saved locally
            {pendingCount > 0 ? ` (${pendingCount} queued)` : ''}.
          </span>
        </div>
      </div>
    );
  }

  if (status === 'syncing' || pendingCount > 0 || status === 'error') {
    return (
      <div className="mb-3 flex items-center justify-between gap-2 rounded-2xl border border-[var(--ih-primary-tint)] bg-[var(--ih-primary-soft)] px-3.5 py-2 text-xs text-[var(--ih-primary)]">
        <div className="flex items-center gap-2">
          <RefreshCw
            className={`h-4 w-4 shrink-0 ${status === 'syncing' ? 'animate-spin' : ''}`}
          />
          <span className="font-medium">
            {status === 'syncing'
              ? 'Synchronizing your records...'
              : `${pendingCount} offline ${pendingCount === 1 ? 'change' : 'changes'} waiting to sync.`}
          </span>
        </div>
        {status !== 'syncing' && (
          <button
            type="button"
            onClick={onSyncNow}
            className="font-bold underline underline-offset-2"
          >
            Sync now
          </button>
        )}
      </div>
    );
  }

  return null;
}