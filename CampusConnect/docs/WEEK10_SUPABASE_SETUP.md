# Week 10: Supabase and React Native

## Client Configuration

The Supabase client is in [src/lib/supabase.ts](../src/lib/supabase.ts). It uses the Expo public environment variables:

```text
EXPO_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLISHABLE_KEY
```

Do not use or place a service-role or secret key in this React Native application. These variables are included in the client bundle and must not be treated as confidential server credentials.

The `.env` file is ignored by Git. Restart Expo after changing environment variables.

## Supabase Dashboard Steps

1. Open your Supabase project.
2. Enable email/password authentication in **Authentication → Providers**.
3. Open **SQL Editor**.
4. Inspect existing tables and policies before running the statements below.
5. Create two test users through the dashboard or with Create Account in the app.
6. Run the table SQL and policies below.

## Table SQL

```sql
create table public.campus_tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(trim(title)) > 0),
  is_complete boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.campus_tasks enable row level security;
```

Before running, inspect whether `public.campus_tasks` already exists. Do not recreate or duplicate an existing table.

## Row-Level Security Policies

```sql
create policy "Users can read their own tasks"
on public.campus_tasks for select
to authenticated
using ((select auth.uid()) = user_id);
```

```sql
create policy "Users can create their own tasks"
on public.campus_tasks for insert
to authenticated
with check ((select auth.uid()) = user_id);
```

```sql
create policy "Users can update their own tasks"
on public.campus_tasks for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);
```

```sql
create policy "Users can delete their own tasks"
on public.campus_tasks for delete
to authenticated
using ((select auth.uid()) = user_id);
```

Check existing policy names before running these statements. RLS is the database security boundary; hiding controls in the app is not sufficient.

- `SELECT using` limits reads to the authenticated user's records.
- `INSERT with check` prevents the authenticated user from assigning a row to another user.
- `UPDATE using` identifies eligible rows and `with check` validates the resulting row.
- `DELETE using` limits deletion to owned rows.

## Application CRUD

[src/data/tasks.ts](../src/data/tasks.ts) provides:

- `listTasks()` selects and descending-orders owned tasks.
- `createTask(title)` trims the title, verifies authentication, and inserts `user_id`.
- `updateTask(id, isComplete)` updates and selects the visible updated row.
- `deleteTask(id)` deletes a row and verifies that a visible row was returned.

The Tasks tab provides email/password authentication, loading and empty states, success/error feedback, create, toggle, delete, and refresh behavior.

## CRUD Testing

1. Start Expo and open the Tasks tab.
2. Create a Supabase account or sign in with an existing test account.
3. Add a non-empty task.
4. Confirm it appears in descending creation order.
5. Toggle it complete and incomplete.
6. Delete it and confirm it disappears.
7. Refresh or reopen the tab and confirm the Supabase-backed state remains.

## Two-Account Security Testing

1. Create User A and User B in Supabase.
2. Sign in as User A and create a task.
3. Copy that task ID for testing.
4. Sign out, sign in as User B, and open Tasks.
5. Confirm User B cannot see User A's task.
6. Confirm direct update and delete calls with User A's task ID are denied or affect no visible row.

These tests must be performed against a real configured Supabase project before reporting them as passed.

## Concept Answers

- **Supabase:** The hosted platform providing PostgreSQL, authentication, APIs, RLS, and other backend services.
- **PostgreSQL:** The relational database storing `campus_tasks`.
- **API:** Supabase-generated HTTP endpoints used by the mobile client to query and modify data.
- **Service-role key:** A highly privileged server credential that bypasses RLS and must never be bundled into a mobile app.
- **RLS read condition:** `(select auth.uid()) = user_id`.
- **Application filtering versus RLS:** Application filtering improves interface behavior but can be bypassed; RLS is enforced by PostgreSQL for every authorized query.
- **Two-user proof:** User A creates a task, User B signs in and cannot list or change the row, including attempts with the known task ID.
- **Optional due-date extension:** Add `due_date timestamptz null`; a suitable validation rule is `check (due_date is null or due_date >= created_at)`.

An in-memory prototype would not replace the Supabase database and is not used here.
