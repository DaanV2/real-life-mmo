DROP INDEX `users_username_unique`;--> statement-breakpoint
ALTER TABLE `users` ADD `display_name` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `users` ADD `campaign_id` text REFERENCES campaigns(id) ON DELETE cascade;--> statement-breakpoint
-- Backfill (hand-written): existing accounts show their username, and players created before
-- character accounts existed join the active campaign (settings values are JSON strings).
UPDATE `users` SET `display_name` = `username` WHERE `display_name` = '';--> statement-breakpoint
UPDATE `users` SET `campaign_id` = (SELECT json_extract(`value`, '$') FROM `settings` WHERE `key` = 'active_campaign_id') WHERE `role` = 'player';--> statement-breakpoint
CREATE UNIQUE INDEX `users_staff_username_unique` ON `users` (`username`) WHERE "users"."campaign_id" IS NULL;--> statement-breakpoint
CREATE UNIQUE INDEX `users_campaign_username_unique` ON `users` (`campaign_id`,`username`) WHERE "users"."campaign_id" IS NOT NULL;
