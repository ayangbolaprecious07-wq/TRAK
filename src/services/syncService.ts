import type { Table } from 'dexie';
import { db } from '@/lib/dexie';
import { getSupabaseClient, isSupabaseConfigured } from '@/lib/supabase';
import type {
  SyncConflictItem,
  SyncQueueItem,
  SyncTableName,
} from '@/types/app';

const SYNC_TABLES: SyncTableName[] = [
  'profiles',
  'internship_information',
  'supervisors',
  'logbook_entries',
  'attendance_records',
  'tasks',
  'reports',
  'notifications',
  'user_preferences',
];

function getDexieTable(tableName: SyncTableName): Table<Record<string, unknown>, string> {
  return db.table(tableName) as Table<Record<string, unknown>, string>;
}

export function computeBackoffDelayMs(attempts: number): number {
  const baseMs = 2000;
  const maxMs = 5 * 60 * 1000;
  return Math.min(maxMs, baseMs * 2 ** Math.max(0, attempts - 1));
}

export async function enqueueSyncOperation(params: {
  userId: string;
  tableName: SyncTableName;
  recordId: string;
  operation: 'upsert' | 'delete';
  payload: Record<string, unknown>;
  baseVersion: number;
}): Promise<void> {
  // Collapse redundant queued items for the same record so the latest state wins locally
  const existing = await db.sync_queue
    .where('user_id')
    .equals(params.userId)
    .filter(
      (item) =>
        item.table_name === params.tableName && item.record_id === params.recordId
    )
    .toArray();

  const preservedBaseVersion =
    existing.length > 0 ? existing[0]!.base_version : params.baseVersion;

  if (existing.length > 0) {
    await db.sync_queue.bulkDelete(existing.map((e) => e.id));
  }

  const queueItem: SyncQueueItem = {
    id: crypto.randomUUID(),
    user_id: params.userId,
    table_name: params.tableName,
    record_id: params.recordId,
    operation: params.operation,
    payload: params.payload,
    base_version: preservedBaseVersion,
    created_at: new Date().toISOString(),
    attempts: 0,
    last_error: null,
    next_retry_at: null,
  };

  await db.sync_queue.put(queueItem);
}

/**
 * Checks whether a remote record changed independently since the offline edit began.
 */
export function hasVersionConflict(
  baseVersion: number,
  remoteRecord: Record<string, unknown> | null
): boolean {
  if (!remoteRecord) return false;
  const remoteVersion = Number(remoteRecord.version ?? 0);
  return remoteVersion > baseVersion;
}

export async function processSyncQueue(
  userId: string,
  options: { ignoreBackoff?: boolean } = {}
): Promise<{ synced: number; conflicts: number; failed: number }> {
  if (!isSupabaseConfigured || !navigator.onLine) {
    return { synced: 0, conflicts: 0, failed: 0 };
  }

  const supabase = getSupabaseClient();
  const now = Date.now();
  const queued = await db.sync_queue
    .where('user_id')
    .equals(userId)
    .sortBy('created_at');

  let synced = 0;
  let conflicts = 0;
  let failed = 0;

  for (const item of queued) {
    if (
      !options.ignoreBackoff &&
      item.next_retry_at &&
      new Date(item.next_retry_at).getTime() > now
    ) {
      continue;
    }

    try {
      if (item.operation === 'delete') {
        const { error } = await supabase
          .from(item.table_name)
          .delete()
          .eq('id', item.record_id)
          .eq('user_id', userId);

        if (error) throw error;
        await db.sync_queue.delete(item.id);
        synced += 1;
        continue;
      }

      // Fetch current remote version before writing to detect concurrent edits
      const { data: remoteRow, error: fetchError } = await supabase
        .from(item.table_name)
        .select('*')
        .eq('id', item.record_id)
        .eq('user_id', userId)
        .maybeSingle();

      if (fetchError) throw fetchError;

      if (hasVersionConflict(item.base_version, remoteRow)) {
        const conflict: SyncConflictItem = {
          id: `${item.table_name}:${item.record_id}`,
          user_id: userId,
          table_name: item.table_name,
          record_id: item.record_id,
          local_record: item.payload,
          remote_record: remoteRow as Record<string, unknown>,
          detected_at: new Date().toISOString(),
        };
        await db.sync_conflicts.put(conflict);
        await db.sync_queue.delete(item.id);
        conflicts += 1;
        continue;
      }

      const nextVersion = remoteRow
        ? Number((remoteRow as Record<string, unknown>).version ?? 1) + 1
        : Math.max(1, Number(item.payload.version ?? 1));

      const recordToSave = {
        ...item.payload,
        user_id: userId,
        version: nextVersion,
        updated_at: new Date().toISOString(),
      };

      const { data: savedRow, error: upsertError } = await supabase
        .from(item.table_name)
        .upsert(recordToSave, { onConflict: 'id' })
        .select('*')
        .single();

      if (upsertError) throw upsertError;

      if (savedRow) {
        await getDexieTable(item.table_name).put(
          savedRow as Record<string, unknown>
        );
      }

      await db.sync_queue.delete(item.id);
      synced += 1;
    } catch (err) {
      const nextAttempts = item.attempts + 1;
      const delayMs = computeBackoffDelayMs(nextAttempts);
      await db.sync_queue.update(item.id, {
        attempts: nextAttempts,
        last_error: err instanceof Error ? err.message : 'Synchronization failed',
        next_retry_at: new Date(Date.now() + delayMs).toISOString(),
      });
      failed += 1;
    }
  }

  return { synced, conflicts, failed };
}

/**
 * Pulls authoritative Supabase records for the authenticated user without overwriting
 * any locally queued unsynchronized changes or unresolved conflicts.
 */
export async function pullRemoteData(userId: string): Promise<void> {
  if (!isSupabaseConfigured || !navigator.onLine) return;

  const supabase = getSupabaseClient();
  const pendingQueue = await db.sync_queue.where('user_id').equals(userId).toArray();
  const pendingSet = new Set(
    pendingQueue.map((q) => `${q.table_name}:${q.record_id}`)
  );
  const existingConflicts = await db.sync_conflicts
    .where('user_id')
    .equals(userId)
    .toArray();
  const conflictSet = new Set(existingConflicts.map((c) => c.id));

  for (const tableName of SYNC_TABLES) {
    const { data, error } = await supabase
      .from(tableName)
      .select('*')
      .eq('user_id', userId);

    if (error || !data) continue;

    const localTable = getDexieTable(tableName);
    const localRows = await localTable.where('user_id').equals(userId).toArray();
    const remoteMap = new Map<string, Record<string, unknown>>();

    for (const row of data as Record<string, unknown>[]) {
      const recordId = String(row.id);
      remoteMap.set(recordId, row);

      const key = `${tableName}:${recordId}`;
      if (pendingSet.has(key) || conflictSet.has(key)) {
        continue;
      }
      await localTable.put(row);
    }

    // Remove records deleted remotely unless they are queued locally
    for (const localRow of localRows) {
      const recordId = String(localRow.id);
      const key = `${tableName}:${recordId}`;
      if (!remoteMap.has(recordId) && !pendingSet.has(key) && !conflictSet.has(key)) {
        await localTable.delete(recordId);
      }
    }
  }

  // Pull document metadata (actual binary blobs remain on-demand/offline-cached)
  const { data: docsData } = await supabase
    .from('documents')
    .select('*')
    .eq('user_id', userId);

  if (docsData) {
    await db.documents.where('user_id').equals(userId).delete();
    if (docsData.length > 0) {
      await db.documents.bulkPut(docsData);
    }
  }
}

export async function resolveSyncConflict(
  userId: string,
  conflictId: string,
  resolution: 'keep_local' | 'keep_remote'
): Promise<void> {
  const conflict = await db.sync_conflicts.get(conflictId);
  if (!conflict || conflict.user_id !== userId) return;

  const localTable = getDexieTable(conflict.table_name);
  const remoteVersion = Number(conflict.remote_record.version ?? 1);

  if (resolution === 'keep_remote') {
    await localTable.put(conflict.remote_record);
    await db.sync_conflicts.delete(conflictId);
    return;
  }

  const promotedLocal = {
    ...conflict.local_record,
    user_id: userId,
    version: remoteVersion + 1,
    updated_at: new Date().toISOString(),
  };

  await localTable.put(promotedLocal);
  await db.sync_conflicts.delete(conflictId);

  await enqueueSyncOperation({
    userId,
    tableName: conflict.table_name,
    recordId: conflict.record_id,
    operation: 'upsert',
    payload: promotedLocal,
    baseVersion: remoteVersion,
  });

  if (navigator.onLine) {
    await processSyncQueue(userId, { ignoreBackoff: true });
  }
}