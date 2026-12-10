CREATE TABLE `inventory_entries` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`item_id` text NOT NULL,
	`quantity` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`item_id`) REFERENCES `items`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `inventory_entries_user_item_unique` ON `inventory_entries` (`user_id`,`item_id`);--> statement-breakpoint
CREATE TABLE `items` (
	`id` text PRIMARY KEY NOT NULL,
	`campaign_id` text NOT NULL,
	`name` text NOT NULL,
	`description` text DEFAULT '' NOT NULL,
	`icon` text,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`campaign_id`) REFERENCES `campaigns`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `items_campaign_name_unique` ON `items` (`campaign_id`,`name`);--> statement-breakpoint
CREATE TABLE `trade_offers` (
	`id` text PRIMARY KEY NOT NULL,
	`trade_id` text NOT NULL,
	`user_id` text NOT NULL,
	`item_id` text NOT NULL,
	`quantity` integer NOT NULL,
	FOREIGN KEY (`trade_id`) REFERENCES `trades`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`item_id`) REFERENCES `items`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `trade_offers_unique` ON `trade_offers` (`trade_id`,`user_id`,`item_id`);--> statement-breakpoint
CREATE TABLE `trades` (
	`id` text PRIMARY KEY NOT NULL,
	`campaign_id` text NOT NULL,
	`initiator_id` text NOT NULL,
	`partner_id` text NOT NULL,
	`status` text DEFAULT 'open' NOT NULL,
	`initiator_gold` integer DEFAULT 0 NOT NULL,
	`partner_gold` integer DEFAULT 0 NOT NULL,
	`initiator_locked` integer DEFAULT false NOT NULL,
	`partner_locked` integer DEFAULT false NOT NULL,
	`initiator_accepted` integer DEFAULT false NOT NULL,
	`partner_accepted` integer DEFAULT false NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`campaign_id`) REFERENCES `campaigns`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`initiator_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`partner_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `trades_initiator_idx` ON `trades` (`initiator_id`);--> statement-breakpoint
CREATE INDEX `trades_partner_idx` ON `trades` (`partner_id`);--> statement-breakpoint
ALTER TABLE `characters` ADD `gold` integer DEFAULT 0 NOT NULL;