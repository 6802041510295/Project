CREATE TABLE `video_answers` (
	`learner_id` text NOT NULL,
	`question` integer NOT NULL,
	`choice` integer NOT NULL,
	`correct` integer NOT NULL,
	PRIMARY KEY(`learner_id`, `question`),
	FOREIGN KEY (`learner_id`) REFERENCES `learners`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `learners` (
	`id` text PRIMARY KEY NOT NULL,
	`display_name` text NOT NULL,
	`email` text NOT NULL,
	`first_seen_at` text NOT NULL,
	`last_seen_at` text NOT NULL,
	`video_ended` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE `video_seconds` (
	`learner_id` text NOT NULL,
	`second` integer NOT NULL,
	PRIMARY KEY(`learner_id`, `second`),
	FOREIGN KEY (`learner_id`) REFERENCES `learners`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `lesson_visits` (
	`learner_id` text NOT NULL,
	`section` text NOT NULL,
	PRIMARY KEY(`learner_id`, `section`),
	FOREIGN KEY (`learner_id`) REFERENCES `learners`(`id`) ON UPDATE no action ON DELETE no action
);
