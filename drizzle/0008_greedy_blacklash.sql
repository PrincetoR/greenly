ALTER TABLE "articles" ADD COLUMN "category_id" text;--> statement-breakpoint
ALTER TABLE "articles" ADD COLUMN "featured" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "articles" ADD COLUMN "views" integer DEFAULT 0 NOT NULL;