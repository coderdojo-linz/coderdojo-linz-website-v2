// Database schema. After a change: npx drizzle-kit generate, then read the generated SQL (docs/database.md explains why).
import { sql } from 'drizzle-orm';
import { check, index, integer, primaryKey, sqliteTable, text, unique, uniqueIndex } from 'drizzle-orm/sqlite-core';

// ---------------------------------------------------------------------------------------------------------------------
// Better Auth

export const user = sqliteTable('user', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  emailVerified: integer('email_verified', { mode: 'boolean' }).default(false).notNull(),
  image: text('image'),
  createdAt: integer('created_at', { mode: 'timestamp_ms' }).default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`).notNull(),
  updatedAt: integer('updated_at', { mode: 'timestamp_ms' })
    .default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`)
    .$onUpdate(() => /* @__PURE__ */ new Date())
    .notNull(),
});

export const session = sqliteTable(
  'session',
  {
    id: text('id').primaryKey(),
    expiresAt: integer('expires_at', { mode: 'timestamp_ms' }).notNull(),
    token: text('token').notNull().unique(),
    createdAt: integer('created_at', { mode: 'timestamp_ms' }).default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`).notNull(),
    updatedAt: integer('updated_at', { mode: 'timestamp_ms' })
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
    ipAddress: text('ip_address'),
    userAgent: text('user_agent'),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
  },
  (table) => [index('session_userId_idx').on(table.userId)],
);

export const account = sqliteTable(
  'account',
  {
    id: text('id').primaryKey(),
    accountId: text('account_id').notNull(),
    providerId: text('provider_id').notNull(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    accessToken: text('access_token'),
    refreshToken: text('refresh_token'),
    idToken: text('id_token'),
    accessTokenExpiresAt: integer('access_token_expires_at', {
      mode: 'timestamp_ms',
    }),
    refreshTokenExpiresAt: integer('refresh_token_expires_at', {
      mode: 'timestamp_ms',
    }),
    scope: text('scope'),
    password: text('password'),
    createdAt: integer('created_at', { mode: 'timestamp_ms' }).default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`).notNull(),
    updatedAt: integer('updated_at', { mode: 'timestamp_ms' })
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [index('account_userId_idx').on(table.userId)],
);

export const verification = sqliteTable(
  'verification',
  {
    id: text('id').primaryKey(),
    identifier: text('identifier').notNull(),
    value: text('value').notNull(),
    expiresAt: integer('expires_at', { mode: 'timestamp_ms' }).notNull(),
    createdAt: integer('created_at', { mode: 'timestamp_ms' }).default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`).notNull(),
    updatedAt: integer('updated_at', { mode: 'timestamp_ms' })
      .default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`)
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [index('verification_identifier_idx').on(table.identifier)],
);

export const rateLimit = sqliteTable('rate_limit', {
  id: text('id').primaryKey(),
  key: text('key').notNull().unique(),
  count: integer('count').notNull(),
  lastRequest: integer('last_request').notNull(),
});

// ---------------------------------------------------------------------------------------------------------------------
// Our own tables. Dates and times of events are Vienna wall time as text, so daylight saving cannot shift them.

export const people = sqliteTable(
  'people',
  {
    id: text('id').primaryKey(),
    /** Empty until the person has a login. */
    userId: text('user_id')
      .unique()
      .references(() => user.id, { onDelete: 'set null' }),
    /** Shown publicly next to workshops. */
    displayName: text('display_name').notNull(),
    /** Mentor area only. */
    fullName: text('full_name'),
    role: text('role', { enum: ['mentor', 'organizer'] })
      .notNull()
      .default('mentor'),
    active: integer('active', { mode: 'boolean' }).notNull().default(true),
    deactivatedAt: text('deactivated_at'),
    /** File name in src/content/mentoren. */
    profileSlug: text('profile_slug').unique(),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (t) => [
    check('people_display_name', sql`length(${t.displayName}) BETWEEN 1 AND 60`),
    check('people_role', sql`${t.role} IN ('mentor','organizer')`),
    check('people_active', sql`${t.active} IN (0,1)`),
  ],
);

export const invitations = sqliteTable(
  'invitations',
  {
    id: text('id').primaryKey(),
    /** SHA-256. The link itself is shown once and never stored. */
    tokenHash: text('token_hash').notNull().unique(),
    personId: text('person_id')
      .notNull()
      .references(() => people.id, { onDelete: 'cascade' }),
    createdBy: text('created_by').references(() => people.id, { onDelete: 'set null' }),
    createdAt: text('created_at').notNull(),
    expiresAt: text('expires_at').notNull(),
    acceptedAt: text('accepted_at'),
    revokedAt: text('revoked_at'),
  },
  (t) => [uniqueIndex('invitations_open').on(t.personId).where(sql`accepted_at IS NULL AND revoked_at IS NULL`)],
);

export const locations = sqliteTable(
  'locations',
  {
    id: text('id').primaryKey(),
    name: text('name').notNull().unique(),
    detail: text('detail'),
    address: text('address').notNull(),
    websiteUrl: text('website_url'),
    mapsUrl: text('maps_url'),
    /** The default times only prefill the event form. */
    defaultStart: text('default_start'),
    defaultEnd: text('default_end'),
    active: integer('active', { mode: 'boolean' }).notNull().default(true),
  },
  (t) => [
    check('locations_website_url', sql`${t.websiteUrl} LIKE 'https://%'`),
    check('locations_maps_url', sql`${t.mapsUrl} LIKE 'https://%'`),
    check('locations_default_start', sql`${t.defaultStart} IS strftime('%H:%M', ${t.defaultStart}) AND ${t.defaultStart} < '24:00'`),
    check('locations_default_end', sql`${t.defaultEnd} IS strftime('%H:%M', ${t.defaultEnd}) AND ${t.defaultEnd} < '24:00'`),
    check('locations_active', sql`${t.active} IN (0,1)`),
  ],
);

export const events = sqliteTable(
  'events',
  {
    id: text('id').primaryKey(),
    eventDate: text('event_date').notNull(),
    startTime: text('start_time'),
    endTime: text('end_time'),
    /** Empty for a regular CoderDojo. */
    title: text('title'),
    locationId: text('location_id').references(() => locations.id, { onDelete: 'restrict' }),
    /** A place that is used once and therefore not in the list: free text, written by an organizer. */
    otherLocation: text('other_location'),
    isOnline: integer('is_online', { mode: 'boolean' }).notNull().default(false),
    status: text('status', { enum: ['draft', 'published', 'cancelled'] })
      .notNull()
      .default('draft'),
    /** Only for the mentor area, never on the public website. */
    mentorsOnly: integer('mentors_only', { mode: 'boolean' }).notNull().default(false),
    signup: text('signup', { enum: ['not_needed', 'external'] })
      .notNull()
      .default('not_needed'),
    signupUrl: text('signup_url'),
    publicNote: text('public_note'),
    cancelReason: text('cancel_reason'),
    internalNote: text('internal_note'),
    /** Id in the old MongoDB. Makes the import repeatable. */
    legacyId: text('legacy_id').unique(),
    /** Random and new on every save, see updateWorkshop in workshops.ts. */
    rev: text('rev').notNull(),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
    updatedBy: text('updated_by').references(() => people.id, { onDelete: 'set null' }),
  },
  (t) => [
    index('events_date').on(t.eventDate, t.status),
    check('events_event_date', sql`${t.eventDate} IS date(${t.eventDate})`),
    check('events_start_time', sql`${t.startTime} IS strftime('%H:%M', ${t.startTime}) AND ${t.startTime} < '24:00'`),
    check('events_end_time', sql`${t.endTime} IS strftime('%H:%M', ${t.endTime}) AND ${t.endTime} < '24:00'`),
    check('events_is_online', sql`${t.isOnline} IN (0,1)`),
    check('events_status', sql`${t.status} IN ('draft','published','cancelled')`),
    check('events_signup', sql`${t.signup} IN ('not_needed','external')`),
    check('events_signup_url', sql`${t.signupUrl} LIKE 'https://%'`),
    check('events_both_times', sql`(${t.startTime} IS NULL) = (${t.endTime} IS NULL)`),
    check('events_time_order', sql`${t.startTime} IS NULL OR ${t.startTime} < ${t.endTime}`),
    check('events_signup_link', sql`(${t.signup} = 'external') = (${t.signupUrl} IS NOT NULL)`),
    check('events_cancel_reason', sql`${t.cancelReason} IS NULL OR ${t.status} = 'cancelled'`),
    check('events_mentors_only', sql`${t.mentorsOnly} IN (0,1)`),
    check('events_other_location', sql`length(${t.otherLocation}) BETWEEN 1 AND 200`),
    check('events_online_location', sql`${t.isOnline} = 0 OR (${t.locationId} IS NULL AND ${t.otherLocation} IS NULL)`),
    check('events_one_location', sql`${t.locationId} IS NULL OR ${t.otherLocation} IS NULL`),
    // Only the mentors can be told about a meeting whose place is still open.
    check(
      'events_place',
      sql`${t.status} = 'draft' OR ${t.isOnline} = 1 OR ${t.mentorsOnly} = 1 OR ${t.locationId} IS NOT NULL OR ${t.otherLocation} IS NOT NULL`,
    ),
  ],
);

export const workshops = sqliteTable(
  'workshops',
  {
    id: text('id').primaryKey(),
    eventId: text('event_id')
      .notNull()
      .references(() => events.id, { onDelete: 'cascade' }),
    /** Part of public links such as /termine/#Elektronikbasteln. */
    shortCode: text('short_code').notNull(),
    title: text('title').notNull(),
    startTime: text('start_time').notNull(),
    endTime: text('end_time').notNull(),
    mode: text('mode', { enum: ['in_person', 'online'] }).notNull(),
    joinUrl: text('join_url'),
    targetAudience: text('target_audience'),
    description: text('description'),
    prerequisites: text('prerequisites'),
    cancelled: integer('cancelled', { mode: 'boolean' }).notNull().default(false),
    rev: text('rev').notNull(),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
    updatedBy: text('updated_by').references(() => people.id, { onDelete: 'set null' }),
  },
  (t) => [
    uniqueIndex('workshops_code').on(t.eventId, sql`${t.shortCode} COLLATE NOCASE`),
    check('workshops_short_code', sql`length(${t.shortCode}) BETWEEN 2 AND 40 AND ${t.shortCode} NOT GLOB '*[^A-Za-z0-9_-]*'`),
    check('workshops_title', sql`length(${t.title}) BETWEEN 1 AND 120`),
    check('workshops_start_time', sql`${t.startTime} IS strftime('%H:%M', ${t.startTime}) AND ${t.startTime} < '24:00'`),
    check('workshops_end_time', sql`${t.endTime} IS strftime('%H:%M', ${t.endTime}) AND ${t.endTime} < '24:00'`),
    check('workshops_mode', sql`${t.mode} IN ('in_person','online')`),
    check('workshops_join_url', sql`${t.joinUrl} LIKE 'https://%'`),
    check('workshops_cancelled', sql`${t.cancelled} IN (0,1)`),
    check('workshops_time_order', sql`${t.startTime} < ${t.endTime}`),
    check('workshops_join_online', sql`${t.mode} = 'online' OR ${t.joinUrl} IS NULL`),
  ],
);

export const workshopMentors = sqliteTable(
  'workshop_mentors',
  {
    workshopId: text('workshop_id')
      .notNull()
      .references(() => workshops.id, { onDelete: 'cascade' }),
    position: integer('position').notNull(),
    personId: text('person_id').references(() => people.id, { onDelete: 'restrict' }),
    guestName: text('guest_name'),
  },
  (t) => [
    primaryKey({ columns: [t.workshopId, t.position] }),
    unique('workshop_mentors_once').on(t.workshopId, t.personId),
    index('workshop_mentors_person').on(t.personId),
    check('workshop_mentors_guest_name', sql`length(${t.guestName}) BETWEEN 1 AND 80`),
    check('workshop_mentors_either', sql`(${t.personId} IS NULL) <> (${t.guestName} IS NULL)`),
  ],
);

export const registrations = sqliteTable(
  'registrations',
  {
    eventId: text('event_id')
      .notNull()
      .references(() => events.id, { onDelete: 'cascade' }),
    personId: text('person_id')
      .notNull()
      .references(() => people.id, { onDelete: 'cascade' }),
    /** No row means that the person has not answered. */
    status: text('status', { enum: ['yes', 'maybe', 'no'] }).notNull(),
    comment: text('comment'),
    updatedAt: text('updated_at').notNull(),
    /** Differs from the person if an organizer entered the answer. */
    updatedBy: text('updated_by').references(() => people.id, { onDelete: 'set null' }),
  },
  (t) => [
    primaryKey({ columns: [t.eventId, t.personId] }),
    index('registrations_person').on(t.personId),
    check('registrations_status', sql`${t.status} IN ('yes','maybe','no')`),
    check('registrations_comment', sql`length(${t.comment}) <= 300`),
  ],
);

export type Person = typeof people.$inferSelect;
export type EventRow = typeof events.$inferSelect;
export type WorkshopRow = typeof workshops.$inferSelect;
export type LocationRow = typeof locations.$inferSelect;
export type RegistrationRow = typeof registrations.$inferSelect;
