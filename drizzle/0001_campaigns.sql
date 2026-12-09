CREATE TABLE `campaigns` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`template_id` text NOT NULL,
	`invite_code` text NOT NULL,
	`signup_mode` text DEFAULT 'invite' NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL
);
