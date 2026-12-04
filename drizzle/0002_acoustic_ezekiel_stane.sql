-- The chat_message_metrics and chat_rate_limits tables (and their foreign keys) are
-- created by 0001_chat_ai_metrics.sql. This file used to create them again, which made
-- `drizzle-kit migrate` fail on a fresh database.
ALTER TABLE "tasks" ADD COLUMN "tags" jsonb DEFAULT '[]'::jsonb;--> statement-breakpoint
ALTER TABLE "tasks" ADD COLUMN "ai_metadata" jsonb DEFAULT '{}'::jsonb;--> statement-breakpoint
ALTER TABLE "tasks" ADD COLUMN "ai_generated" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "tasks" ADD COLUMN "story_points" integer;
