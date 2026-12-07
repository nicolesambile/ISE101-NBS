# Week 13: Offline-First Local Tasks

## What changed

The Local Tasks tab now keeps account-scoped task records in the existing
`campus_connect.db` SQLite database. It remains separate from the cloud Tasks
tab: local changes are never uploaded automatically, and the cloud task screen
continues to use its existing service.

The SQLite `local_tasks` table is extended in place with:

- `cloud_id`: stable UUID used for idempotent cloud upserts
- `owner_id`: authenticated Supabase user ID that owns the local record
- `updated_at` and `sync_status`: local change and queue state
- `last_sync_error` and `deleted_at`: retry feedback and deletion tombstones

Initialization checks existing columns and adds only missing columns. Existing
Week 12 records are preserved, assigned stable cloud UUIDs, and left unowned.
They are not visible to any account and are not synced until the user explicitly
reviews and confirms assigning them to the currently signed-in account.

## Local-first behavior

Create, edit, complete, and delete operations write to SQLite and remain
available when the device is offline. New or changed records are marked
`pending`; failed attempts are marked `failed`. The screen displays connection
state, queued-task count, per-task sync state, and operation feedback.

Deleting a previously synchronized task first creates a local tombstone. It is
removed from SQLite only after the authenticated cloud deletion succeeds. A
task created and deleted before its first upload can be safely removed without
ever creating a cloud row.

## Manual synchronization

Synchronization runs only after the user presses **Sync Now**. It confirms the
active Supabase user matches the local owner, then processes that user's queue
one task at a time. Stable UUIDs make retries idempotent. Local state is marked
synced only after the corresponding Supabase operation succeeds; failures
remain in SQLite for a later retry.

The current policy is local-to-cloud only: the app does not download cloud
changes or resolve conflicts by timestamp. A queued local change can overwrite
an existing cloud version of the same task when the next manual sync succeeds.
Use one account across devices and review conflicts outside this feature.

## Validation

To exercise the feature, sign in with a configured Supabase project, create or
edit tasks while online and offline, and use **Sync Now** after reconnecting.
Confirm the tasks appear only in the signed-in user's `campus_tasks` rows and
that a failed request leaves local records queued. Legacy Week 12 tasks should
remain unassigned until explicitly adopted.

Sync behavior depends on the configured Supabase URL, key, table schema, and
RLS policies. A network connection indicator alone does not guarantee that the
Supabase project is reachable.
