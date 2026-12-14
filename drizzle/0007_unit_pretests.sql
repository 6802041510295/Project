CREATE TABLE `unit_pretests` (
	`learner_id` text NOT NULL,
	`unit` text NOT NULL,
	`score` integer NOT NULL,
	`submitted_at` text NOT NULL,
	PRIMARY KEY(`learner_id`, `unit`)
);
