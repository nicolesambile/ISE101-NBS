# Week 12: Local SQLite Tasks

## Implementation

CampusConnect now includes a separate local task feature:

- Database file: `campus_connect.db`
- Table: `local_tasks`
- Columns: `id`, `title`, `is_complete`, and `created_at`
- Database service: `src/db/localDatabase.ts`
- CRUD service: `src/db/localTaskService.ts`
- Screen: `src/app/(tabs)/local-tasks.tsx`

The Local Tasks tab stores records on the device using Expo SQLite and remains
separate from the existing cloud Tasks tab. Week 13 added explicit, manual
syncing for account-assigned records; see [WEEK13_OFFLINE_SYNC.md](./WEEK13_OFFLINE_SYNC.md).

## Persistence

The `CREATE TABLE IF NOT EXISTS` statement preserves existing records. The database is initialized once through a shared `dbPromise`, and a `PRAGMA journal_mode = WAL` statement enables write-ahead logging.

No reset or `DROP TABLE` operation is used.

## SQL operations

- Select tasks ordered by descending ID.
- Insert trimmed titles using a parameter.
- Update completion using `0` or `1` and a task ID parameter.
- Mark a task for deletion using its ID parameter. Week 13 retains a local
  tombstone until its cloud deletion succeeds.

## Testing

1. Open the Local Tasks tab.
2. Enter a whitespace-only title and confirm validation appears.
3. Add several local tasks.
4. Mark tasks complete and incomplete.
5. Delete a task.
6. Close and restart the app.
7. Confirm remaining local tasks still appear.
8. Compare the Local Tasks tab with the Supabase Tasks tab to confirm they remain separate.
