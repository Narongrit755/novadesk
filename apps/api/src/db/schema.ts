import { sql } from 'drizzle-orm'
import { check, index, pgEnum, pgTable, text, timestamp, uuid, varchar } from 'drizzle-orm/pg-core'

// Enum values must match docs/api/openapi.yaml (RequestStatus, RequestPriority, RequestCategory).
export const requestStatus = pgEnum('request_status', ['new', 'assigned', 'in_progress', 'resolved', 'closed'])
export const requestPriority = pgEnum('request_priority', ['low', 'medium', 'high', 'urgent'])
export const requestCategory = pgEnum('request_category', ['it', 'facility', 'hr', 'other'])

export const staffRoles = ['requester', 'agent'] as const

export const staff = pgTable(
  'staff',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    name: text('name').notNull(),
    email: text('email').notNull().unique(),
    role: text('role', { enum: staffRoles }).notNull(),
  },
  (t) => [check('staff_role_check', sql`${t.role} in ('requester', 'agent')`)],
)

export const serviceRequests = pgTable(
  'service_requests',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    title: varchar('title', { length: 150 }).notNull(),
    description: text('description').notNull(),
    category: requestCategory('category').notNull(),
    priority: requestPriority('priority').notNull().default('medium'),
    status: requestStatus('status').notNull().default('new'),
    requesterName: varchar('requester_name', { length: 100 }).notNull(),
    requesterId: uuid('requester_id')
      .notNull()
      .references(() => staff.id),
    assigneeId: uuid('assignee_id').references(() => staff.id),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check('service_requests_title_length', sql`char_length(${t.title}) between 5 and 150`),
    check('service_requests_description_length', sql`char_length(${t.description}) between 10 and 5000`),
    check('service_requests_requester_name_length', sql`char_length(${t.requesterName}) between 1 and 100`),
    // Title search (AC-15) uses ILIKE '%term%', which a btree index cannot serve. The trigram GIN index
    // needs the pg_trgm extension, enabled by the hand-written migration 0001_enable_pg_trgm.sql.
    index('service_requests_title_trgm_idx').using('gin', t.title.op('gin_trgm_ops')),
  ],
)

// ADR-0001: append-only status history, written in the same transaction as the status change.
export const requestEvents = pgTable(
  'request_events',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    requestId: uuid('request_id')
      .notNull()
      .references(() => serviceRequests.id, { onDelete: 'cascade' }),
    actorId: uuid('actor_id')
      .notNull()
      .references(() => staff.id),
    fromStatus: requestStatus('from_status'),
    toStatus: requestStatus('to_status').notNull(),
    note: text('note'),
    // clock_timestamp() (not now()) so events in one transaction still get distinct, ordered times.
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .default(sql`clock_timestamp()`),
  },
  (t) => [index('request_events_request_id_created_at_idx').on(t.requestId, t.createdAt)],
)
