-- Meetings of the mentors may be published without a place, and every event may have one as free text. SQLite cannot
-- change the rule "events_place", so the table is rebuilt. DROP TABLE also deletes the answers and workshops of all
-- events (docs/database.md), so they are saved first and restored at the end. test/unit/migrations.test.ts tries it.
CREATE TABLE `saved_registrations` AS SELECT * FROM `registrations`;--> statement-breakpoint
CREATE TABLE `saved_workshops` AS SELECT * FROM `workshops`;--> statement-breakpoint
CREATE TABLE `saved_workshop_mentors` AS SELECT * FROM `workshop_mentors`;--> statement-breakpoint
CREATE TABLE `__new_events` (
	`id` text PRIMARY KEY NOT NULL,
	`event_date` text NOT NULL,
	`start_time` text,
	`end_time` text,
	`title` text,
	`location_id` text,
	`other_location` text,
	`is_online` integer DEFAULT false NOT NULL,
	`status` text DEFAULT 'draft' NOT NULL,
	`mentors_only` integer DEFAULT false NOT NULL,
	`signup` text DEFAULT 'not_needed' NOT NULL,
	`signup_url` text,
	`public_note` text,
	`cancel_reason` text,
	`internal_note` text,
	`legacy_id` text,
	`rev` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`updated_by` text,
	FOREIGN KEY (`location_id`) REFERENCES `locations`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`updated_by`) REFERENCES `people`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "events_event_date" CHECK("__new_events"."event_date" IS date("__new_events"."event_date")),
	CONSTRAINT "events_start_time" CHECK("__new_events"."start_time" IS strftime('%H:%M', "__new_events"."start_time") AND "__new_events"."start_time" < '24:00'),
	CONSTRAINT "events_end_time" CHECK("__new_events"."end_time" IS strftime('%H:%M', "__new_events"."end_time") AND "__new_events"."end_time" < '24:00'),
	CONSTRAINT "events_is_online" CHECK("__new_events"."is_online" IN (0,1)),
	CONSTRAINT "events_status" CHECK("__new_events"."status" IN ('draft','published','cancelled')),
	CONSTRAINT "events_signup" CHECK("__new_events"."signup" IN ('not_needed','external')),
	CONSTRAINT "events_signup_url" CHECK("__new_events"."signup_url" LIKE 'https://%'),
	CONSTRAINT "events_both_times" CHECK(("__new_events"."start_time" IS NULL) = ("__new_events"."end_time" IS NULL)),
	CONSTRAINT "events_time_order" CHECK("__new_events"."start_time" IS NULL OR "__new_events"."start_time" < "__new_events"."end_time"),
	CONSTRAINT "events_signup_link" CHECK(("__new_events"."signup" = 'external') = ("__new_events"."signup_url" IS NOT NULL)),
	CONSTRAINT "events_cancel_reason" CHECK("__new_events"."cancel_reason" IS NULL OR "__new_events"."status" = 'cancelled'),
	CONSTRAINT "events_mentors_only" CHECK("__new_events"."mentors_only" IN (0,1)),
	CONSTRAINT "events_other_location" CHECK(length("__new_events"."other_location") BETWEEN 1 AND 200),
	CONSTRAINT "events_online_location" CHECK("__new_events"."is_online" = 0 OR ("__new_events"."location_id" IS NULL AND "__new_events"."other_location" IS NULL)),
	CONSTRAINT "events_one_location" CHECK("__new_events"."location_id" IS NULL OR "__new_events"."other_location" IS NULL),
	CONSTRAINT "events_place" CHECK("__new_events"."status" = 'draft' OR "__new_events"."is_online" = 1 OR "__new_events"."mentors_only" = 1 OR "__new_events"."location_id" IS NOT NULL OR "__new_events"."other_location" IS NOT NULL)
) STRICT;
--> statement-breakpoint
INSERT INTO `__new_events`("id", "event_date", "start_time", "end_time", "title", "location_id", "other_location", "is_online", "status", "mentors_only", "signup", "signup_url", "public_note", "cancel_reason", "internal_note", "legacy_id", "rev", "created_at", "updated_at", "updated_by") SELECT "id", "event_date", "start_time", "end_time", "title", "location_id", NULL, "is_online", "status", "mentors_only", "signup", "signup_url", "public_note", "cancel_reason", "internal_note", "legacy_id", "rev", "created_at", "updated_at", "updated_by" FROM `events`;--> statement-breakpoint
DROP TABLE `events`;--> statement-breakpoint
ALTER TABLE `__new_events` RENAME TO `events`;--> statement-breakpoint
CREATE UNIQUE INDEX `events_legacy_id_unique` ON `events` (`legacy_id`);--> statement-breakpoint
CREATE INDEX `events_date` ON `events` (`event_date`,`status`);--> statement-breakpoint
INSERT INTO `registrations` (`event_id`, `person_id`, `status`, `comment`, `updated_at`, `updated_by`) SELECT `event_id`, `person_id`, `status`, `comment`, `updated_at`, `updated_by` FROM `saved_registrations`;--> statement-breakpoint
INSERT INTO `workshops` (`id`, `event_id`, `short_code`, `title`, `start_time`, `end_time`, `mode`, `join_url`, `target_audience`, `description`, `prerequisites`, `cancelled`, `rev`, `created_at`, `updated_at`, `updated_by`) SELECT `id`, `event_id`, `short_code`, `title`, `start_time`, `end_time`, `mode`, `join_url`, `target_audience`, `description`, `prerequisites`, `cancelled`, `rev`, `created_at`, `updated_at`, `updated_by` FROM `saved_workshops`;--> statement-breakpoint
INSERT INTO `workshop_mentors` (`workshop_id`, `position`, `person_id`, `guest_name`) SELECT `workshop_id`, `position`, `person_id`, `guest_name` FROM `saved_workshop_mentors`;--> statement-breakpoint
DROP TABLE `saved_registrations`;--> statement-breakpoint
DROP TABLE `saved_workshops`;--> statement-breakpoint
DROP TABLE `saved_workshop_mentors`;
