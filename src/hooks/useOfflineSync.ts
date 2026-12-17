import { useCallback, useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/lib/dexie';
import { processSyncQueue, pullRemoteData } from '@/services/syncService';
import type { SyncStatusState } from '@/types/app';
import { useNetworkStatus } from './useNetworkStatus';

export function useOfflineSync(userId: string | undefined) {
  const isOnline = useNetworkStatus();
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);

  const pendingItems = useLiveQuery(
    async () => {
      if (!userId) return [];
      return db.sync_queue.where('user_id').equals(userId).toArray();
    },
    [userId],
    []
  );

  const conflicts = useLiveQuery(
    async () => {
      if (!userId) return [];
      return db.sync_conflicts.where('user_id').equals(userId).toArray();
    },
    [userId],
    []
  );

  const triggerSync = useCallback(
    async (forcePull = false) => {
      if (!userId || !navigator.onLine || isSyncing) return;
      setIsSyncing(true);
      try {
        await processSyncQueue(userId, { ignoreBackoff: true });
        if (forcePull) {
          await pullRemoteData(userId);
        }
        setLastSyncedAt(new Date().toISOString());
      } finally {
        setIsSyncing(false);
      }
    },
    [userId, isSyncing]
  );

  useEffect(() => {
    if (isOnline && userId) {
      void triggerSync(true);
    }
  }, [isOnline, userId]); // eslint-disable-line react-hooks/exhaustive-deps

  const hasErrors = pendingItems.some((item) => item.attempts > 0);
  let status: SyncStatusState = 'idle';
  if (!isOnline) status = 'offline';
  else if (isSyncing) status = 'syncing';
  else if (conflicts.length > 0) status = 'conflict';
  else if (hasErrors) status = 'error';

  return {
    isOnline,
    isSyncing,
    pendingCount: pendingItems.length,
    conflicts,
    status,
    lastSyncedAt,
    triggerSync,
  };
}