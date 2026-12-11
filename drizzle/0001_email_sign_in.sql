CREATE TABLE `email_sessions` (
	`token_hash` text PRIMARY KEY NOT NULL,
	`email` text NOT NULL,
	`expires_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `email_session_expires` ON `email_sessions` (`expires_at`);
--> statement-breakpoint
CREATE TABLE `email_sign_in_links` (
	`token_hash` text PRIMARY KEY NOT NULL,
	`email` text NOT NULL,
	`network_hash` text NOT NULL,
	`created_at` integer NOT NULL,
	`expires_at` integer NOT NULL,
	`used_at` integer
);
--> statement-breakpoint
CREATE INDEX `email_sign_in_created` ON `email_sign_in_links` (`created_at`);
--> statement-breakpoint
CREATE INDEX `email_sign_in_address` ON `email_sign_in_links` (`email`,`created_at`);
--> statement-breakpoint
CREATE INDEX `email_sign_in_network` ON `email_sign_in_links` (`network_hash`,`created_at`);
