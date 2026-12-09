CREATE TABLE `characters` (
	`user_id` text PRIMARY KEY NOT NULL,
	`species` text DEFAULT '' NOT NULL,
	`class_name` text DEFAULT '' NOT NULL,
	`level` integer DEFAULT 1 NOT NULL,
	`portrait` text,
	`attributes` text DEFAULT '{}' NOT NULL,
	`resources` text DEFAULT '{}' NOT NULL,
	`stats` text DEFAULT '{}' NOT NULL,
	`abilities` text DEFAULT '[]' NOT NULL,
	`completed_at` integer,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
