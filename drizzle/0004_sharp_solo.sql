CREATE TABLE `character_effects` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`effect_id` text NOT NULL,
	`rounds_left` integer,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`effect_id`) REFERENCES `status_effects`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `character_effects_user_id_idx` ON `character_effects` (`user_id`);--> statement-breakpoint
CREATE TABLE `status_effects` (
	`id` text PRIMARY KEY NOT NULL,
	`campaign_id` text NOT NULL,
	`name` text NOT NULL,
	`description` text DEFAULT '' NOT NULL,
	`icon` text,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`campaign_id`) REFERENCES `campaigns`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `status_effects_campaign_name_unique` ON `status_effects` (`campaign_id`,`name`);