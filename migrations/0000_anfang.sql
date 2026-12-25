CREATE TABLE `account` (
	`id` text PRIMARY KEY NOT NULL,
	`account_id` text NOT NULL,
	`provider_id` text NOT NULL,
	`user_id` text NOT NULL,
	`access_token` text,
	`refresh_token` text,
	`id_token` text,
	`access_token_expires_at` integer,
	`refresh_token_expires_at` integer,
	`scope` text,
	`password` text,
	`created_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
) STRICT;
--> statement-breakpoint
CREATE INDEX `account_userId_idx` ON `account` (`user_id`);--> statement-breakpoint
CREATE TABLE `events` (
	`id` text PRIMARY KEY NOT NULL,
	`event_date` text NOT NULL,
	`start_time` text,
	`end_time` text,
	`title` text,
	`location_id` text,
	`is_online` integer DEFAULT false NOT NULL,
	`status` text DEFAULT 'draft' NOT NULL,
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
	CONSTRAINT "events_event_date" CHECK("events"."event_date" IS date("events"."event_date")),
	CONSTRAINT "events_start_time" CHECK("events"."start_time" IS strftime('%H:%M', "events"."start_time") AND "events"."start_time" < '24:00'),
	CONSTRAINT "events_end_time" CHECK("events"."end_time" IS strftime('%H:%M', "events"."end_time") AND "events"."end_time" < '24:00'),
	CONSTRAINT "events_is_online" CHECK("events"."is_online" IN (0,1)),
	CONSTRAINT "events_status" CHECK("events"."status" IN ('draft','published','cancelled')),
	CONSTRAINT "events_signup" CHECK("events"."signup" IN ('not_needed','external')),
	CONSTRAINT "events_signup_url" CHECK("events"."signup_url" LIKE 'https://%'),
	CONSTRAINT "events_both_times" CHECK(("events"."start_time" IS NULL) = ("events"."end_time" IS NULL)),
	CONSTRAINT "events_time_order" CHECK("events"."start_time" IS NULL OR "events"."start_time" < "events"."end_time"),
	CONSTRAINT "events_signup_link" CHECK(("events"."signup" = 'external') = ("events"."signup_url" IS NOT NULL)),
	CONSTRAINT "events_cancel_reason" CHECK("events"."cancel_reason" IS NULL OR "events"."status" = 'cancelled'),
	CONSTRAINT "events_online_location" CHECK("events"."is_online" = 0 OR "events"."location_id" IS NULL),
	CONSTRAINT "events_place" CHECK("events"."status" = 'draft' OR "events"."is_online" = 1 OR "events"."location_id" IS NOT NULL)
) STRICT;
--> statement-breakpoint
CREATE UNIQUE INDEX `events_legacy_id_unique` ON `events` (`legacy_id`);--> statement-breakpoint
CREATE INDEX `events_date` ON `events` (`event_date`,`status`);--> statement-breakpoint
CREATE TABLE `invitations` (
	`id` text PRIMARY KEY NOT NULL,
	`token_hash` text NOT NULL,
	`person_id` text NOT NULL,
	`created_by` text,
	`created_at` text NOT NULL,
	`expires_at` text NOT NULL,
	`accepted_at` text,
	`revoked_at` text,
	FOREIGN KEY (`person_id`) REFERENCES `people`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`created_by`) REFERENCES `people`(`id`) ON UPDATE no action ON DELETE set null
) STRICT;
--> statement-breakpoint
CREATE UNIQUE INDEX `invitations_token_hash_unique` ON `invitations` (`token_hash`);--> statement-breakpoint
CREATE UNIQUE INDEX `invitations_open` ON `invitations` (`person_id`) WHERE accepted_at IS NULL AND revoked_at IS NULL;--> statement-breakpoint
CREATE TABLE `locations` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`detail` text,
	`address` text NOT NULL,
	`website_url` text,
	`maps_url` text,
	`default_start` text,
	`default_end` text,
	`active` integer DEFAULT true NOT NULL,
	CONSTRAINT "locations_website_url" CHECK("locations"."website_url" LIKE 'https://%'),
	CONSTRAINT "locations_maps_url" CHECK("locations"."maps_url" LIKE 'https://%'),
	CONSTRAINT "locations_default_start" CHECK("locations"."default_start" IS strftime('%H:%M', "locations"."default_start") AND "locations"."default_start" < '24:00'),
	CONSTRAINT "locations_default_end" CHECK("locations"."default_end" IS strftime('%H:%M', "locations"."default_end") AND "locations"."default_end" < '24:00'),
	CONSTRAINT "locations_active" CHECK("locations"."active" IN (0,1))
) STRICT;
--> statement-breakpoint
CREATE UNIQUE INDEX `locations_name_unique` ON `locations` (`name`);--> statement-breakpoint
CREATE TABLE `people` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text,
	`display_name` text NOT NULL,
	`full_name` text,
	`role` text DEFAULT 'mentor' NOT NULL,
	`active` integer DEFAULT true NOT NULL,
	`deactivated_at` text,
	`profile_slug` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "people_display_name" CHECK(length("people"."display_name") BETWEEN 1 AND 60),
	CONSTRAINT "people_role" CHECK("people"."role" IN ('mentor','organizer')),
	CONSTRAINT "people_active" CHECK("people"."active" IN (0,1))
) STRICT;
--> statement-breakpoint
CREATE UNIQUE INDEX `people_user_id_unique` ON `people` (`user_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `people_profile_slug_unique` ON `people` (`profile_slug`);--> statement-breakpoint
CREATE TABLE `rate_limit` (
	`id` text PRIMARY KEY NOT NULL,
	`key` text NOT NULL,
	`count` integer NOT NULL,
	`last_request` integer NOT NULL
) STRICT;
--> statement-breakpoint
CREATE UNIQUE INDEX `rate_limit_key_unique` ON `rate_limit` (`key`);--> statement-breakpoint
CREATE TABLE `registrations` (
	`event_id` text NOT NULL,
	`person_id` text NOT NULL,
	`status` text NOT NULL,
	`comment` text,
	`updated_at` text NOT NULL,
	`updated_by` text,
	PRIMARY KEY(`event_id`, `person_id`),
	FOREIGN KEY (`event_id`) REFERENCES `events`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`person_id`) REFERENCES `people`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`updated_by`) REFERENCES `people`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "registrations_status" CHECK("registrations"."status" IN ('yes','maybe','no')),
	CONSTRAINT "registrations_comment" CHECK(length("registrations"."comment") <= 300)
) STRICT;
--> statement-breakpoint
CREATE INDEX `registrations_person` ON `registrations` (`person_id`);--> statement-breakpoint
CREATE TABLE `session` (
	`id` text PRIMARY KEY NOT NULL,
	`expires_at` integer NOT NULL,
	`token` text NOT NULL,
	`created_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	`updated_at` integer NOT NULL,
	`ip_address` text,
	`user_agent` text,
	`user_id` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
) STRICT;
--> statement-breakpoint
CREATE UNIQUE INDEX `session_token_unique` ON `session` (`token`);--> statement-breakpoint
CREATE INDEX `session_userId_idx` ON `session` (`user_id`);--> statement-breakpoint
CREATE TABLE `user` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`email` text NOT NULL,
	`email_verified` integer DEFAULT false NOT NULL,
	`image` text,
	`created_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	`updated_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL
) STRICT;
--> statement-breakpoint
CREATE UNIQUE INDEX `user_email_unique` ON `user` (`email`);--> statement-breakpoint
CREATE TABLE `verification` (
	`id` text PRIMARY KEY NOT NULL,
	`identifier` text NOT NULL,
	`value` text NOT NULL,
	`expires_at` integer NOT NULL,
	`created_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	`updated_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL
) STRICT;
--> statement-breakpoint
CREATE INDEX `verification_identifier_idx` ON `verification` (`identifier`);--> statement-breakpoint
CREATE TABLE `workshop_mentors` (
	`workshop_id` text NOT NULL,
	`position` integer NOT NULL,
	`person_id` text,
	`guest_name` text,
	PRIMARY KEY(`workshop_id`, `position`),
	FOREIGN KEY (`workshop_id`) REFERENCES `workshops`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`person_id`) REFERENCES `people`(`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "workshop_mentors_guest_name" CHECK(length("workshop_mentors"."guest_name") BETWEEN 1 AND 80),
	CONSTRAINT "workshop_mentors_either" CHECK(("workshop_mentors"."person_id" IS NULL) <> ("workshop_mentors"."guest_name" IS NULL))
) STRICT;
--> statement-breakpoint
CREATE INDEX `workshop_mentors_person` ON `workshop_mentors` (`person_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `workshop_mentors_once` ON `workshop_mentors` (`workshop_id`,`person_id`);--> statement-breakpoint
CREATE TABLE `workshops` (
	`id` text PRIMARY KEY NOT NULL,
	`event_id` text NOT NULL,
	`short_code` text NOT NULL,
	`title` text NOT NULL,
	`start_time` text NOT NULL,
	`end_time` text NOT NULL,
	`mode` text NOT NULL,
	`join_url` text,
	`target_audience` text,
	`description` text,
	`prerequisites` text,
	`cancelled` integer DEFAULT false NOT NULL,
	`rev` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`updated_by` text,
	FOREIGN KEY (`event_id`) REFERENCES `events`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`updated_by`) REFERENCES `people`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "workshops_short_code" CHECK(length("workshops"."short_code") BETWEEN 2 AND 40 AND "workshops"."short_code" NOT GLOB '*[^A-Za-z0-9_-]*'),
	CONSTRAINT "workshops_title" CHECK(length("workshops"."title") BETWEEN 1 AND 120),
	CONSTRAINT "workshops_start_time" CHECK("workshops"."start_time" IS strftime('%H:%M', "workshops"."start_time") AND "workshops"."start_time" < '24:00'),
	CONSTRAINT "workshops_end_time" CHECK("workshops"."end_time" IS strftime('%H:%M', "workshops"."end_time") AND "workshops"."end_time" < '24:00'),
	CONSTRAINT "workshops_mode" CHECK("workshops"."mode" IN ('in_person','online')),
	CONSTRAINT "workshops_join_url" CHECK("workshops"."join_url" LIKE 'https://%'),
	CONSTRAINT "workshops_cancelled" CHECK("workshops"."cancelled" IN (0,1)),
	CONSTRAINT "workshops_time_order" CHECK("workshops"."start_time" < "workshops"."end_time"),
	CONSTRAINT "workshops_join_online" CHECK("workshops"."mode" = 'online' OR "workshops"."join_url" IS NULL)
) STRICT;
--> statement-breakpoint
CREATE UNIQUE INDEX `workshops_code` ON `workshops` (`event_id`,"short_code" COLLATE NOCASE);