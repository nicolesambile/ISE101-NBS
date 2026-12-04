# Week 9: Database Concepts and Data Modeling

## A. Data Dictionaries

### User

| Field | Data type | Required | Description |
|---|---|---|---|
| `userId` | `string` | Required | Unique user identifier and primary key. |
| `displayName` | `string` | Required | User's display name. |
| `email` | `string` | Required | User's email address. |
| `role` | `string` | Required | Application role, such as student or administrator. |
| `createdAt` | `string` | Required | Account creation timestamp in ISO 8601 format. |
| `updatedAt` | `string` | Required | Last account update timestamp in ISO 8601 format. |

### Announcement

| Field | Data type | Required | Description |
|---|---|---|---|
| `announcementId` | `string` | Required | Unique announcement identifier and primary key. |
| `title` | `string` | Required | Announcement title. |
| `body` | `string` | Required | Announcement content. |
| `category` | `string` | Required | Announcement category. |
| `authorId` | `string` | Required | Foreign key referencing `userId`. |
| `publishedAt` | `string` | Required | Publication timestamp in ISO 8601 format. |
| `isRead` | `boolean` | Required | Week 9 read/unread status. |

The existing `id`, `read`, and `details` properties remain in [types/announcement.ts](../types/announcement.ts) to preserve Weeks 1–8 compatibility. `id` corresponds to `announcementId`, `read` corresponds to `isRead`, and `details` corresponds to the announcement content.

### CampusTask

| Field | Data type | Required | Description |
|---|---|---|---|
| `taskId` | `string` | Required | Unique task identifier and primary key. |
| `ownerId` | `string` | Required | Foreign key referencing `userId`. |
| `title` | `string` | Required | Task title. |
| `description` | `string` | Optional | Additional task details. |
| `isCompleted` | `boolean` | Required | Whether the task is complete. |
| `createdAt` | `string` | Required | Creation timestamp in ISO 8601 format. |
| `updatedAt` | `string` | Required | Last update timestamp in ISO 8601 format. |

## B. Entity Relationships

```text
USER (1) -------- (Many) TASKS
  PK: userId              FK: ownerId

USER (1) -------- (Many) ANNOUNCEMENTS
  PK: userId              FK: authorId

TASKS (Many) ---> (1) USER
ANNOUNCEMENTS (Many) ---> (1) USER
```

- `userId` is the primary key of `User`.
- `taskId` is the primary key of `CampusTask`.
- `announcementId` is the primary key of `Announcement`.
- `ownerId` in `CampusTask` is a foreign key to `User.userId`.
- `authorId` in `Announcement` is a foreign key to `User.userId`.
- One user can own many tasks or author many announcements.
- The application can filter tasks with `ownerId` and find announcement authors with `authorId`.

## C. TypeScript Models

The models are stored in:

- [types/user.ts](../types/user.ts)
- [types/task.ts](../types/task.ts)
- [types/announcement.ts](../types/announcement.ts)

## D. Sample Data

Fictional sample records are in [data/sampleCampusData.ts](../data/sampleCampusData.ts).

Valid task JSON record:

```json
{
  "taskId": "TASK-001",
  "ownerId": "USER-001",
  "title": "Complete Mobile Programming Activity",
  "description": "Finish the CampusConnect Week 9 activity.",
  "isCompleted": false,
  "createdAt": "2026-12-04T08:00:00Z",
  "updatedAt": "2026-12-04T08:00:00Z"
}
```

## E. CRUD Mapping

| CRUD Operation | CampusConnect Action | Common HTTP Method | Description |
|---|---|---|---|
| Create | Create a task or submit an announcement | `POST` | Adds a new owned record. |
| Read | View all tasks or announcements, or open one record | `GET` | Retrieves a collection or an individual record. |
| Update | Edit a task or mark it completed/read | `PUT` or `PATCH` | Changes an existing record and updates `updatedAt` or status fields. |
| Delete | Remove a task owned by the user | `DELETE` | Confirms and removes the selected record. |

To create a task, the application validates the task fields and owner, then sends a new record. Reading uses an owner or identifier to select all tasks or one task. Editing changes the stored record and refreshes `updatedAt`; a completed task should set `isCompleted` to `true`. Deletion should confirm the action and remove the record from both the local state and the backing store.

CRUD describes data operations. HTTP methods describe request semantics for an API. A local prototype or cloud API may implement the same CRUD behavior with different underlying mechanisms.

## F. Storage Strategy

CampusConnect should use a **hybrid storage strategy**. Local relational storage, such as SQLite, can cache structured task and announcement records and support dependable offline access. AsyncStorage or another key-value store is suitable for small preferences such as theme and notification settings, but not for structured entity collections. A cloud relational or NoSQL database can provide a shared source of truth across devices and authenticated users. A hybrid design keeps cached records available during interruptions while synchronizing authorized changes when connectivity returns. SQLite is a good fit for relational task and announcement records, while cloud synchronization should be secured and centralized. This approach improves continuity without making offline use the final source of truth.

## G. Offline Synchronization

If a user edits a task while offline, the app should update the local copy and mark the change as pending. When connectivity returns, it should queue the pending mutation and send it to the cloud. Synchronization should use identifiers and timestamps to determine whether records are stale or conflict with server changes. One risk is simultaneous edits on two devices overwriting a newer change. A mitigation is last-write-wins metadata, version numbers, or server-validated conflict resolution, plus strict authorization checks.

Sensitive records such as email addresses and account data must be encrypted in transit and, where appropriate, at rest. Authentication and authorization must prevent users from reading or changing records owned by another user.

## H. Concept Answers

- **Relational database:** Stores structured records in tables with schemas and relationships.
- **NoSQL database:** Stores flexible or document-oriented records that may not require a fixed relational schema.
- **CRUD:** Create, Read, Update, and Delete operations for managing records.
- **HTTP methods:** `POST`, `GET`, `PUT`/`PATCH`, and `DELETE` commonly communicate CRUD intent across an API.
- **Primary key:** A unique identifier for a record.
- **Foreign key:** An identifier that references a record in another entity.
- **Local storage:** Device storage that supports caching and offline use.
- **Cloud storage:** Centralized data that can be shared across devices and users.
- **Hybrid storage:** Local offline data plus cloud synchronization and centralized authority.
- **Offline synchronization:** Applying queued local changes after connectivity returns.

## I. Optional CRUD Prototype

A temporary in-memory repository could implement:

```typescript
createTask(task: CampusTask): Promise<void>
readTasks(ownerId: string): Promise<CampusTask[]>
updateTask(taskId: string, changes: Partial<CampusTask>): Promise<void>
deleteTask(taskId: string): Promise<void>
```

It should validate identifiers, filter tasks by `ownerId`, change `updatedAt` during updates, prevent owner changes, and optionally confirm UI deletion. An in-memory prototype does not preserve records after application restart and is not a database implementation.

No database package or backend endpoint is required for this laboratory activity.

## J. Reflection

Database structure gives CampusConnect consistent identifiers, field types, and relationships instead of disconnected screen-level objects. CRUD operations provide clear behaviors for creating, viewing, editing, and deleting user data. A local layer can keep important tasks and announcements available when connectivity is weak or unavailable. Cloud storage enables the same records to be shared securely across devices. A hybrid synchronization design improves reliability but requires timestamps or versioning to detect conflicting edits. Authentication, authorization, and protected storage are essential because user accounts and campus records contain potentially sensitive information.
