ALTER TABLE "stamps" ADD COLUMN "design" jsonb;--> statement-breakpoint
ALTER TABLE "stamps" ADD COLUMN "groups" jsonb DEFAULT '{"categoryIds":[],"collections":[]}'::jsonb NOT NULL;