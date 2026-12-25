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
  // Routine notifications can be merged without asking the student.
  const notificationConflicts = await db.sync_conflicts.where('user_id').equals(userId)
    .filter(c => c.table_name === 'notifications').toArray();
  for (const conflict of notificationConflicts) {
    const remote = conflict.remote_record;
    const merged = {
      ...remote,
      is_read: Boolean(remote.is_read || conflict.local_record.is_read),
    };
    await enqueueSyncOperation({
      userId, tableName: 'notifications', recordId: conflict.record_id,
      operation: 'upsert', payload: merged, baseVersion: Number(remote.version ?? 0),
    });
    await db.sync_conflicts.delete(conflict.id);
  }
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

      if (item.table_name === 'notifications' && remoteRow && !Array.isArray(remoteRow)) {
        // Notification content is generated. Preserve the cloud copy and merge read state.
        const remote = remoteRow as Record<string, unknown>;
        if (remote.is_read || !item.payload.is_read) {
          await db.notifications.put(remote as unknown as import('@/types/database').NotificationRecord);
          await db.sync_queue.delete(item.id);
          synced += 1;
          continue;
        }
        item.payload = { ...remote, is_read: true };
      } else if (hasVersionConflict(item.base_version, remoteRow)) {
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

      // Older offline queues may contain fields no longer stored by these tables.
      const allowedFields = item.table_name === 'logbook_entries'
        ? new Set(['id', 'user_id', 'entry_date', 'week_number', 'title', 'description', 'hours_spent', 'created_at', 'updated_at', 'version'])
        : item.table_name === 'reports'
          ? new Set(['id', 'user_id', 'report_type', 'title', 'period_label', 'period_start', 'period_end', 'content', 'status', 'created_at', 'updated_at', 'version'])
          : null;
      const payload = allowedFields
        ? Object.fromEntries(Object.entries(item.payload).filter(([key]) => allowedFields.has(key)))
        : item.payload;
      const recordToSave = {
        ...payload,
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
  const batchSize = 200;

  for (const tableName of SYNC_TABLES) {
    const remoteVersions = new Map<string, number>();
    let inventoryComplete = true;

    // Fetch only IDs and versions to identify changed records. Page through
    // the inventory so the server's row limit cannot truncate reconciliation.
    for (let offset = 0; ; offset += batchSize) {
      const { data, error } = await supabase
        .from(tableName)
        .select('id,version')
        .eq('user_id', userId)
        .order('id')
        .range(offset, offset + batchSize - 1);
      if (error || !data) {
        inventoryComplete = false;
        break;
      }
      const rows = data as Record<string, unknown>[];
      for (const row of rows) {
        remoteVersions.set(String(row.id), Number(row.version ?? 0));
      }
      if (rows.length < batchSize) break;
    }
    if (!inventoryComplete) continue;

    const localTable = getDexieTable(tableName);
    const localRows = await localTable.where('user_id').equals(userId).toArray();
    const localVersions = new Map(localRows.map(row => [String(row.id), Number(row.version ?? 0)]));
    const changedIds = [...remoteVersions].filter(
      ([id, version]) => !localVersions.has(id) || version > (localVersions.get(id) ?? 0)
    ).map(([id]) => id);

    let fetchedAll = true;
    for (let offset = 0; offset < changedIds.length; offset += batchSize) {
      const ids = changedIds.slice(offset, offset + batchSize);
      const { data, error } = await supabase
        .from(tableName)
        .select('*')
        .eq('user_id', userId)
        .in('id', ids);
      if (error || !data) {
        fetchedAll = false;
        break;
      }
      // Recheck local work after the network request before applying remote rows.
      await db.transaction('rw', localTable, db.sync_queue, db.sync_conflicts, async () => {
        const queue = await db.sync_queue.where('user_id').equals(userId).toArray();
        const conflicts = await db.sync_conflicts.where('user_id').equals(userId).toArray();
        const protectedIds = new Set([
          ...queue.filter(q => q.table_name === tableName).map(q => q.record_id),
          ...conflicts.filter(c => c.table_name === tableName).map(c => c.record_id),
        ]);
        for (const row of data as Record<string, unknown>[]) {
          const id = String(row.id);
          if (protectedIds.has(id)) continue;
          const current = await localTable.get(id);
          if (!current || Number(row.version ?? 0) > Number(current.version ?? 0)) {
            await localTable.put(row);
          }
        }
      });
    }
    if (!fetchedAll) continue;

    const missingIds = localRows.filter(row => !remoteVersions.has(String(row.id))).map(row => String(row.id));
    for (let offset = 0; offset < missingIds.length; offset += batchSize) {
      const ids = missingIds.slice(offset, offset + batchSize);
      // Confirm absence again before removing a local record.
      const { data, error } = await supabase.from(tableName)
        .select('id').eq('user_id', userId).in('id', ids);
      if (error || !data) continue;
      const present = new Set((data as Record<string, unknown>[]).map(row => String(row.id)));
      await db.transaction('rw', localTable, db.sync_queue, db.sync_conflicts, async () => {
        const queue = await db.sync_queue.where('user_id').equals(userId).toArray();
        const conflicts = await db.sync_conflicts.where('user_id').equals(userId).toArray();
        const protectedIds = new Set([
          ...queue.filter(q => q.table_name === tableName).map(q => q.record_id),
          ...conflicts.filter(c => c.table_name === tableName).map(c => c.record_id),
        ]);
        await localTable.bulkDelete(ids.filter(id => !present.has(id) && !protectedIds.has(id)));
      });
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
