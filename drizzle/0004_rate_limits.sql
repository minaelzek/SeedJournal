CREATE TABLE `rate_limits` (
	`bucket` text NOT NULL,
	`hit_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `rate_limits_bucket_hit_idx` ON `rate_limits` (`bucket`,`hit_at`);
