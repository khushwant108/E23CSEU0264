# Notification System — Architectural Design

> A comprehensive system design document covering REST API contracts, database schema, query optimisation, caching strategy, and asynchronous messaging for a campus-wide notification platform.

---

## Stage 1: REST API Design & Real-Time Updates

### Guiding Principles

The API follows REST conventions: stateless, resource-oriented, and versioned under `/api/v1`. Authentication is handled via Bearer tokens in the `Authorization` header on every request.

---

### Endpoint: Fetch Notifications

**`GET /api/v1/notifications`**

| Query Parameter   | Type    | Required | Description                                      |
|-------------------|---------|----------|--------------------------------------------------|
| `student_id`      | integer | Yes      | The authenticated student's ID                   |
| `page`            | integer | No       | Page number for pagination (default: `1`)        |
| `limit`           | integer | No       | Records per page (default: `20`, max: `100`)     |
| `notification_type` | string | No      | Filter by type: `Placement`, `Result`, `Event`   |
| `is_read`         | boolean | No       | Filter by read status (`true` / `false`)         |

**Request Example**
```
GET /api/v1/notifications?student_id=1042&page=1&limit=20&is_read=false
Authorization: Bearer <token>
```

**Success Response — `200 OK`**
```json
{
  "status": "success",
  "data": {
    "notifications": [
      {
        "id": 101,
        "student_id": 1042,
        "type": "Placement",
        "message": "Campus recruitment drive by Acme Corp on 15 May.",
        "is_read": false,
        "created_at": "2024-05-10T09:30:00Z"
      },
      {
        "id": 98,
        "student_id": 1042,
        "type": "Result",
        "message": "Your Semester 6 results have been published.",
        "is_read": false,
        "created_at": "2024-05-09T14:00:00Z"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total_records": 47,
      "total_pages": 3
    }
  }
}
```

**Error Response — `401 Unauthorized`**
```json
{
  "status": "error",
  "error": {
    "code": "UNAUTHORIZED",
    "message": "Invalid or expired Bearer token."
  }
}
```

---

### Endpoint: Mark Notification as Read

**`PATCH /api/v1/notifications/{notification_id}/read`**

| Path Parameter    | Type    | Description                          |
|-------------------|---------|--------------------------------------|
| `notification_id` | integer | The ID of the notification to update |

**Request Example**
```
PATCH /api/v1/notifications/101/read
Authorization: Bearer <token>
Content-Type: application/json

{
  "student_id": 1042
}
```

**Success Response — `200 OK`**
```json
{
  "status": "success",
  "data": {
    "id": 101,
    "is_read": true,
    "read_at": "2024-05-11T10:15:00Z"
  }
}
```

**Error Response — `404 Not Found`**
```json
{
  "status": "error",
  "error": {
    "code": "NOT_FOUND",
    "message": "Notification with ID 101 does not exist or does not belong to this student."
  }
}
```

---

### Endpoint: Mark All as Read

**`PATCH /api/v1/notifications/read-all`**

Bulk-marks all unread notifications for a given student as read in a single transaction.

**Request Body**
```json
{
  "student_id": 1042
}
```

**Success Response — `200 OK`**
```json
{
  "status": "success",
  "data": {
    "updated_count": 12
  }
}
```

---

### Real-Time Updates with Server-Sent Events (SSE)

Polling is wasteful. Instead the system uses **Server-Sent Events** — a lightweight, unidirectional HTTP/1.1 push mechanism perfectly suited for notifications.

**Why SSE over WebSockets?**

| Concern           | SSE                            | WebSockets                     |
|-------------------|--------------------------------|--------------------------------|
| Direction         | Server → Client only           | Bidirectional                  |
| Protocol          | Plain HTTP (CDN/proxy-friendly)| Custom WS upgrade              |
| Auto-reconnect    | Built into browser `EventSource`| Must implement manually        |
| Firewall traversal| Excellent (port 80/443)       | Sometimes blocked              |
| Overhead          | Very low                       | Low, but heavier handshake     |

Since clients only *receive* notifications (no need to push data back on the same channel), SSE is the pragmatic, lower-complexity choice.

**`GET /api/v1/notifications/stream`**

```
GET /api/v1/notifications/stream?student_id=1042
Authorization: Bearer <token>
Accept: text/event-stream
```

**Server sends events in this format:**
```
event: new_notification
data: {"id":205,"type":"Placement","message":"Infosys drive tomorrow at 10 AM!","created_at":"2024-05-11T08:00:00Z"}

event: notification_read
data: {"id":101,"is_read":true}

: keep-alive
```

The client listens using the browser's native `EventSource` API. On network drop, `EventSource` automatically reconnects using the `Last-Event-ID` header so no events are missed.

---

## Stage 2: PostgreSQL Database Schema

### Schema Design

```sql
-- Students table (referenced by notifications)
CREATE TABLE students (
    id            SERIAL PRIMARY KEY,
    name          VARCHAR(255)        NOT NULL,
    email         VARCHAR(255) UNIQUE NOT NULL,
    department    VARCHAR(100),
    created_at    TIMESTAMPTZ         NOT NULL DEFAULT NOW()
);

-- Core notifications table
CREATE TABLE notifications (
    id                BIGSERIAL PRIMARY KEY,
    student_id        INTEGER             NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    notification_type VARCHAR(50)         NOT NULL CHECK (notification_type IN ('Placement', 'Result', 'Event')),
    message           TEXT                NOT NULL,
    is_read           BOOLEAN             NOT NULL DEFAULT FALSE,
    read_at           TIMESTAMPTZ,
    created_at        TIMESTAMPTZ         NOT NULL DEFAULT NOW()
);

-- Composite index: the most common query pattern
CREATE INDEX idx_notifications_student_read_created
    ON notifications (student_id, is_read, created_at DESC);

-- Index to support type-based filtering efficiently
CREATE INDEX idx_notifications_type_created
    ON notifications (notification_type, created_at DESC);
```

### Why `BIGSERIAL` for notifications?

`SERIAL` tops out at ~2.1 billion rows. A campus system sending thousands of notifications per day can exceed this in years. `BIGSERIAL` supports up to ~9.2 × 10¹⁸ rows — effectively unlimited for any realistic workload.

---

### Handling Massive Scale

#### Horizontal Partitioning (Table Partitioning)

PostgreSQL's native **declarative partitioning** splits the `notifications` table into smaller child tables without any application-layer changes.

```sql
-- Range-partition by creation month
CREATE TABLE notifications (
    id                BIGSERIAL,
    student_id        INTEGER    NOT NULL,
    notification_type VARCHAR(50),
    message           TEXT,
    is_read           BOOLEAN    DEFAULT FALSE,
    read_at           TIMESTAMPTZ,
    created_at        TIMESTAMPTZ NOT NULL
) PARTITION BY RANGE (created_at);

CREATE TABLE notifications_2024_q1
    PARTITION OF notifications
    FOR VALUES FROM ('2024-01-01') TO ('2024-04-01');

CREATE TABLE notifications_2024_q2
    PARTITION OF notifications
    FOR VALUES FROM ('2024-04-01') TO ('2024-07-01');
-- ... and so on per quarter
```

The query planner automatically prunes irrelevant partitions — a query for the last 7 days only scans the current quarter's table.

#### Application-Level Sharding

For multi-tenant deployments (e.g., multiple campuses), shard by `student_id % N` across `N` PostgreSQL instances. Each shard holds a subset of students. A lightweight routing layer (e.g., Pgpool-II or a custom service) maps a `student_id` to the correct shard.

#### Data Archiving Strategy

Old, read notifications consume disk and slow vacuuming. Use a **hot/cold archiving** pattern:

1. A nightly CRON job moves notifications older than 6 months and `is_read = true` into a `notifications_archive` table (identical schema).
2. `notifications_archive` lives on cheaper storage (spinning disks or an object store via `file_fdw`).
3. The application queries the live table by default; historical searches hit the archive only on explicit user request.

---

## Stage 3: Query Analysis & Optimisation

### The Slow Query

```sql
SELECT *
FROM   notifications
WHERE  student_id = 1042
  AND  is_read = false
ORDER BY created_at ASC;
```

### Why It Is Slow Without Composite Indexes

1. **Sequential scan** — Without any index the planner performs a full table scan, reading every row in `notifications` and checking both predicates. With millions of rows this is catastrophically slow.

2. **Single-column index is insufficient** — If only `student_id` is indexed, PostgreSQL fetches all rows for student 1042 (potentially thousands) into memory, then filters `is_read = false` in-memory, and finally performs an expensive in-memory sort on `created_at`.

3. **Sort cost** — `ORDER BY created_at` without an index-supported ordering forces a **filesort**, which is O(n log n) and spills to disk when the working set exceeds `work_mem`.

4. **`SELECT *` amplifies I/O** — Fetching every column prevents index-only scans. The planner must visit the heap page for each qualifying row tuple (heap fetch), multiplying random I/O.

**The composite index from Stage 2 resolves all three issues:**
```sql
CREATE INDEX idx_notifications_student_read_created
    ON notifications (student_id, is_read, created_at DESC);
```
PostgreSQL can now satisfy the entire query — both predicates and the sort — from the index alone without touching the heap.

---

### Query: Students Who Received a "Placement" Notification in the Last 7 Days

```sql
SELECT DISTINCT
    s.id          AS student_id,
    s.name,
    s.email,
    s.department,
    n.message     AS placement_message,
    n.created_at  AS notified_at
FROM notifications n
JOIN students s ON s.id = n.student_id
WHERE n.notification_type = 'Placement'
  AND n.created_at >= NOW() - INTERVAL '7 days'
ORDER BY n.created_at DESC;
```

This query leverages `idx_notifications_type_created` for an efficient index scan and joins the small `students` table using a hash join, keeping execution time sub-millisecond on properly indexed data.

---

## Stage 4: Redis Caching Layer

### Cache Strategy: Cache-Aside (Lazy Loading)

The application manages the cache explicitly — it never writes to Redis blindly; it populates the cache only on a cache miss.

```
Client Request
      │
      ▼
 Application ──► Redis ──► HIT? ──► Return cached JSON
                    │
                   MISS
                    │
                    ▼
              PostgreSQL ──► Fetch rows
                    │
                    ▼
            Write to Redis (TTL: 60 s)
                    │
                    ▼
            Return response to client
```

### Cache Key Schema

```
notifications:{student_id}:page:{page}:limit:{limit}:type:{type}:read:{is_read}
```

Example: `notifications:1042:page:1:limit:20:type:all:read:false`

### What to Cache and For How Long

| Data                         | Cache TTL | Rationale                                           |
|------------------------------|-----------|-----------------------------------------------------|
| Paginated notification list  | 60 s      | Acceptable staleness; reduces 95%+ of DB reads      |
| Unread notification count    | 30 s      | Users expect near-real-time badge counts            |
| Single notification detail   | 5 min     | Immutable content; only `is_read` changes           |
| Student profile              | 10 min    | Rarely changes                                      |

### Cache Invalidation

When a notification is marked as read, the application:
1. Updates PostgreSQL (`PATCH /notifications/{id}/read`)
2. Deletes the affected cache keys using a wildcard pattern: `DEL notifications:1042:*`

For bulk operations (`read-all`), invalidate all keys for that student in a single pipeline command.

### Tradeoffs of Stale Data

| Benefit                             | Risk                                                   |
|-------------------------------------|--------------------------------------------------------|
| Dramatically reduced DB load (95%+) | User sees stale unread count for up to 30–60 seconds   |
| Sub-millisecond response times      | Two users on different servers may see different states|
| Horizontal scalability              | Cache stampede if TTL expires under high concurrency   |
| Cost reduction (fewer DB replicas)  | Redis adds operational complexity and memory cost      |

**Mitigating stale data risks:**
- **Probabilistic early expiration** — Randomly refresh the cache slightly before TTL expires (Twitter's technique) to prevent thundering herd.
- **Event-driven invalidation** — Emit a `notification.read` domain event that a cache-invalidation service consumes immediately, rather than waiting for TTL.
- **Read-your-writes consistency** — After a user marks a notification as read, update their local state optimistically on the client so they never see the stale version themselves.

---

## Stage 5: Decoupled Asynchronous "Notify All" Architecture

### The Problem with a Synchronous Script

A naïve synchronous implementation:

```
for each student:
    INSERT into notifications DB
    send email via SMTP
```

This is fundamentally broken at scale for three reasons:

1. **Reliability** — If the SMTP server times out mid-loop, the script dies. Students processed before the failure get the email; those after get nothing. There is no way to safely resume without re-sending duplicates.

2. **Performance** — SMTP calls are slow (100–500 ms each). Notifying 5,000 students takes ~10–40 minutes sequentially. During this time the admin's process is blocked and no other work can proceed.

3. **Tight coupling** — The DB write and the email send are a single transaction. If email sending is temporarily unavailable (SMTP downtime), no notifications are persisted either — a double failure.

---

### The Solution: Message Broker Decoupling

A **Message Broker** (RabbitMQ, Apache Kafka, or AWS SQS) acts as a durable, ordered queue between the producer (the admin action) and the consumer (the email sender).

```
┌────────────────────┐
│   Admin Portal /   │
│   Trigger Service  │
└────────┬───────────┘
         │  1. INSERT batch into notifications table (DB write — fast)
         │  2. Publish one message per student to the queue (fire-and-forget)
         ▼
┌────────────────────┐
│   PostgreSQL DB    │  ← Notification rows persisted immediately
└────────────────────┘

┌────────────────────┐
│  RabbitMQ Queue    │  ← Durable: survives broker restarts
│  (notify_all_queue)│
└────────┬───────────┘
         │  Messages consumed asynchronously
         ▼
┌────────────────────────────────────────┐
│  Email Worker Pool (N parallel workers)│
│  - Dequeue one message                 │
│  - Send email via SMTP/SendGrid        │
│  - On success: ACK message (removed)   │
│  - On failure: NACK → message requeued │
│    with exponential back-off           │
└────────────────────────────────────────┘
```

### Why This Architecture Is Reliable

| Property               | Implementation Detail                                                         |
|------------------------|-------------------------------------------------------------------------------|
| **Durability**         | RabbitMQ persists messages to disk; they survive broker restarts              |
| **Guaranteed delivery**| Workers only ACK (remove) a message after the email is confirmed sent         |
| **Automatic retry**    | NACK on failure returns the message to the queue; workers retry with back-off |
| **Parallelism**        | N worker instances process messages concurrently; 5,000 emails in minutes     |
| **Decoupled failures** | SMTP downtime does not affect DB persistence; emails are sent when SMTP recovers|
| **Dead Letter Queue**  | After M failed retries, messages move to a DLQ for manual inspection          |
| **Observability**      | Queue depth, consumer lag, and DLQ counts provide real-time health metrics    |

### Message Schema (Published to RabbitMQ)

```json
{
  "event": "notify_student",
  "payload": {
    "student_id": 1042,
    "notification_id": 205,
    "email": "student@campus.edu",
    "notification_type": "Placement",
    "message": "Acme Corp placement drive on 15 May at 10 AM.",
    "created_at": "2024-05-11T08:00:00Z"
  },
  "metadata": {
    "published_at": "2024-05-11T08:00:01Z",
    "retry_count": 0
  }
}
```

### Ordering Guarantee

For notification systems, strict global ordering is usually unnecessary. However if ordering matters (e.g., "Result" before "Placement" for the same student), use RabbitMQ's **consistent hashing exchange** to route all messages for a given `student_id` to the same queue partition, preserving per-student FIFO order while still enabling parallel processing across students.
