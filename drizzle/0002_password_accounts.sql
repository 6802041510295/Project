CREATE TABLE `password_accounts` (
	`email` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`display_name` text NOT NULL,
	`password_hash` text NOT NULL,
	`salt` text NOT NULL,
	`email_verified` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `password_accounts_user_id_unique` ON `password_accounts` (`user_id`);--> statement-breakpoint
CREATE TABLE `password_attempts` (
	`id` integer PRIMARY KEY NOT NULL,
	`address_hash` text NOT NULL,
	`network_hash` text NOT NULL,
	`attempted_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `password_attempt_address` ON `password_attempts` (`address_hash`,`attempted_at`);--> statement-breakpoint
CREATE INDEX `password_attempt_network` ON `password_attempts` (`network_hash`,`attempted_at`);--> statement-breakpoint
CREATE INDEX `password_attempt_time` ON `password_attempts` (`attempted_at`);--> statement-breakpoint
ALTER TABLE `email_sessions` ADD `password_account` text;--> statement-breakpoint
ALTER TABLE `learners` ADD `email_verified` integer DEFAULT 1 NOT NULL;