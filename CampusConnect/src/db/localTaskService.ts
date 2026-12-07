import * as Crypto from 'expo-crypto';

import { dbPromise } from './localDatabase';

export type SyncStatus = 'pending' | 'synced' | 'failed';

export type LocalTask = {
  id: number;
  cloud_id: string;
  owner_id: string | null;
  title: string;
  is_complete: number;
  created_at: string;
  updated_at: string;
  sync_status: SyncStatus;
  last_sync_error: string | null;
  deleted_at: string | null;
};

export async function getLocalTasks(ownerId: string): Promise<LocalTask[]> {
  const db = await dbPromise;
  return db.getAllAsync<LocalTask>(
    `SELECT id, cloud_id, owner_id, title, is_complete, created_at,
            updated_at, sync_status, last_sync_error, deleted_at
     FROM local_tasks
     WHERE owner_id = ? AND deleted_at IS NULL
     ORDER BY id DESC;`,
    ownerId,
  );
}

export async function getUnassignedLocalTaskCount(): Promise<number> {
  const db = await dbPromise;
  const row = await db.getFirstAsync<{ count: number }>(
    `SELECT COUNT(*) AS count
     FROM local_tasks
     WHERE owner_id IS NULL AND deleted_at IS NULL;`,
  );
  return row?.count ?? 0;
}

export async function assignUnownedLocalTasks(ownerId: string): Promise<number> {
  const db = await dbPromise;
  const result = await db.runAsync(
    `UPDATE local_tasks
     SET owner_id = ?, sync_status = 'pending', updated_at = CURRENT_TIMESTAMP,
         last_sync_error = NULL
     WHERE owner_id IS NULL AND deleted_at IS NULL;`,
    ownerId,
  );
  return result.changes;
}

export async function addLocalTask(
  title: string,
  ownerId: string,
): Promise<number> {
  const cleanTitle = title.trim();
  if (!cleanTitle) {
    throw new Error('Enter a task title.');
  }

  const db = await dbPromise;
  const result = await db.runAsync(
    `INSERT INTO local_tasks
       (cloud_id, owner_id, title, is_complete, updated_at, sync_status)
     VALUES (?, ?, ?, 0, CURRENT_TIMESTAMP, 'pending');`,
    Crypto.randomUUID(),
    ownerId,
    cleanTitle,
  );
  return result.lastInsertRowId;
}

export async function updateLocalTaskTitle(
  id: number,
  ownerId: string,
  title: string,
): Promise<void> {
  const cleanTitle = title.trim();
  if (!cleanTitle) {
    throw new Error('Enter a task title.');
  }

  const db = await dbPromise;
  const result = await db.runAsync(
    `UPDATE local_tasks
     SET title = ?, updated_at = CURRENT_TIMESTAMP, sync_status = 'pending',
         last_sync_error = NULL
     WHERE id = ? AND owner_id = ? AND deleted_at IS NULL;`,
    cleanTitle,
    id,
    ownerId,
  );
  if (result.changes === 0) {
    throw new Error('The local task could not be updated.');
  }
}

export async function setLocalTaskComplete(
  id: number,
  ownerId: string,
  complete: boolean,
): Promise<void> {
  const db = await dbPromise;
  const result = await db.runAsync(
    `UPDATE local_tasks
     SET is_complete = ?, updated_at = CURRENT_TIMESTAMP,
         sync_status = 'pending', last_sync_error = NULL
     WHERE id = ? AND owner_id = ? AND deleted_at IS NULL;`,
    complete ? 1 : 0,
    id,
    ownerId,
  );
  if (result.changes === 0) {
    throw new Error('The local task could not be updated.');
  }
}

export async function removeLocalTask(
  id: number,
  ownerId: string,
): Promise<void> {
  const db = await dbPromise;
  const result = await db.runAsync(
    `UPDATE local_tasks
     SET deleted_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP,
         sync_status = 'pending', last_sync_error = NULL
     WHERE id = ? AND owner_id = ? AND deleted_at IS NULL;`,
    id,
    ownerId,
  );
  if (result.changes === 0) {
    throw new Error('The local task could not be found.');
  }
}

export async function getTasksToSync(ownerId: string): Promise<LocalTask[]> {
  const db = await dbPromise;
  return db.getAllAsync<LocalTask>(
    `SELECT id, cloud_id, owner_id, title, is_complete, created_at,
            updated_at, sync_status, last_sync_error, deleted_at
     FROM local_tasks
     WHERE owner_id = ? AND sync_status IN ('pending', 'failed')
     ORDER BY id ASC;`,
    ownerId,
  );
}

export async function markLocalTaskSynced(
  id: number,
  ownerId: string,
  deleted: boolean,
): Promise<void> {
  const db = await dbPromise;
  if (deleted) {
    await db.runAsync(
      `DELETE FROM local_tasks
       WHERE id = ? AND owner_id = ? AND deleted_at IS NOT NULL;`,
      id,
      ownerId,
    );
    return;
  }

  await db.runAsync(
    `UPDATE local_tasks
     SET sync_status = 'synced', last_sync_error = NULL
     WHERE id = ? AND owner_id = ? AND deleted_at IS NULL;`,
    id,
    ownerId,
  );
}

export async function markLocalTaskSyncFailed(
  id: number,
  ownerId: string,
): Promise<void> {
  const db = await dbPromise;
  await db.runAsync(
    `UPDATE local_tasks
     SET sync_status = 'failed',
         last_sync_error = 'Sync failed. Retry when connected and signed in.'
     WHERE id = ? AND owner_id = ?;`,
    id,
    ownerId,
  );
}
