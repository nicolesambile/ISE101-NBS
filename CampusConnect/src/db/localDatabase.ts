import * as Crypto from 'expo-crypto';
import * as SQLite from 'expo-sqlite';

export const dbPromise = SQLite.openDatabaseAsync('campus_connect.db');

let initializationPromise: Promise<void> | null = null;

export function initializeLocalDatabase(): Promise<void> {
  if (!initializationPromise) {
    initializationPromise = initializeDatabase().catch(error => {
      initializationPromise = null;
      throw error;
    });
  }
  return initializationPromise;
}

async function initializeDatabase(): Promise<void> {
  const db = await dbPromise;

  await db.execAsync(`
    PRAGMA journal_mode = WAL;

    CREATE TABLE IF NOT EXISTS local_tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      is_complete INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  `);

  const columns = await db.getAllAsync<{ name: string }>(
    'PRAGMA table_info(local_tasks);',
  );
  const columnNames = new Set(columns.map(column => column.name));
  const migrations: [string, string][] = [
    ['cloud_id', 'TEXT'],
    ['owner_id', 'TEXT'],
    ['updated_at', 'TEXT'],
    ['sync_status', "TEXT NOT NULL DEFAULT 'pending' CHECK (sync_status IN ('pending', 'synced', 'failed'))"],
    ['last_sync_error', 'TEXT'],
    ['deleted_at', 'TEXT'],
  ];

  for (const [column, definition] of migrations) {
    if (!columnNames.has(column)) {
      await db.execAsync(
        `ALTER TABLE local_tasks ADD COLUMN ${column} ${definition};`,
      );
    }
  }

  await db.runAsync(
    `UPDATE local_tasks
     SET updated_at = COALESCE(updated_at, created_at, CURRENT_TIMESTAMP)
     WHERE updated_at IS NULL;`,
  );

  const legacyRows = await db.getAllAsync<{ id: number }>(
    'SELECT id FROM local_tasks WHERE cloud_id IS NULL;',
  );
  for (const row of legacyRows) {
    await db.runAsync(
      'UPDATE local_tasks SET cloud_id = ? WHERE id = ? AND cloud_id IS NULL;',
      Crypto.randomUUID(),
      row.id,
    );
  }
}
