import { db } from '@/lib/dexie';
import type { InternHubBackupBundle } from '@/types/app';
import { processSyncQueue, enqueueSyncOperation } from './syncService';

export async function exportUserBackup(userId: string): Promise<InternHubBackupBundle> {
  const [
    profile,
    internshipInformation,
    supervisors,
    logbookEntries,
    attendanceRecords,
    tasks,
    reports,
    documentsMetadata,
    preferences,
    notifications,
  ] = await Promise.all([
    db.profiles.where('user_id').equals(userId).first(),
    db.internship_information.where('user_id').equals(userId).first(),
    db.supervisors.where('user_id').equals(userId).toArray(),
    db.logbook_entries.where('user_id').equals(userId).toArray(),
    db.attendance_records.where('user_id').equals(userId).toArray(),
    db.tasks.where('user_id').equals(userId).toArray(),
    db.reports.where('user_id').equals(userId).toArray(),
    db.documents.where('user_id').equals(userId).toArray(),
    db.user_preferences.where('user_id').equals(userId).first(),
    db.notifications.where('user_id').equals(userId).toArray(),
  ]);

  return {
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    userId,
    profile: profile ?? null,
    internshipInformation: internshipInformation ?? null,
    supervisors,
    logbookEntries,
    attendanceRecords,
    tasks,
    reports,
    documentsMetadata,
    preferences: preferences ?? null,
    notifications,
  };
}

export async function restoreUserBackup(
  activeUserId: string,
  rawJson: string
): Promise<{ restoredCount: number }> {
  let parsed: InternHubBackupBundle;
  try {
    parsed = JSON.parse(rawJson) as InternHubBackupBundle;
  } catch {
    throw new Error('Invalid JSON backup file.');
  }

  if (!parsed || parsed.schemaVersion !== 1 || !Array.isArray(parsed.logbookEntries)) {
    throw new Error('Unrecognized InternHub backup format.');
  }

  let restoredCount = 0;

  const restoreArray = async <T extends { id: string; user_id: string; version?: number }>(
    tableName:
      | 'supervisors'
      | 'logbook_entries'
      | 'attendance_records'
      | 'tasks'
      | 'reports',
    items: T[] | undefined
  ) => {
    if (!Array.isArray(items)) return;
    for (const item of items) {
      if (!item?.id) continue;
      const owned = { ...item, user_id: activeUserId, version: Number(item.version ?? 1) };
      await db.table(tableName).put(owned);
      await enqueueSyncOperation({
        userId: activeUserId,
        tableName,
        recordId: owned.id,
        operation: 'upsert',
        payload: owned as unknown as Record<string, unknown>,
        baseVersion: Math.max(0, owned.version - 1),
      });
      restoredCount += 1;
    }
  };

  if (parsed.internshipInformation?.id) {
    const ownedInfo = {
      ...parsed.internshipInformation,
      user_id: activeUserId,
    };
    await db.internship_information.put(ownedInfo);
    await enqueueSyncOperation({
      userId: activeUserId,
      tableName: 'internship_information',
      recordId: ownedInfo.id,
      operation: 'upsert',
      payload: ownedInfo as unknown as Record<string, unknown>,
      baseVersion: Math.max(0, Number(ownedInfo.version ?? 1) - 1),
    });
    restoredCount += 1;
  }

  await restoreArray('supervisors', parsed.supervisors);
  await restoreArray('logbook_entries', parsed.logbookEntries);
  await restoreArray('attendance_records', parsed.attendanceRecords);
  await restoreArray('tasks', parsed.tasks);
  await restoreArray('reports', parsed.reports);

  if (navigator.onLine) {
    await processSyncQueue(activeUserId, { ignoreBackoff: true });
  }

  return { restoredCount };
}