CREATE TABLE `agglomerative_assessments` (
	`learner_id` text NOT NULL,
	`mode` text NOT NULL,
	`score` integer NOT NULL,
	`submitted_at` text NOT NULL,
	PRIMARY KEY(`learner_id`, `mode`)
);
