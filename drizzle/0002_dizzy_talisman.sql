CREATE TABLE "stamps" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"image" text NOT NULL,
	"corner" text DEFAULT 'bottom-right' NOT NULL,
	"size" integer DEFAULT 14 NOT NULL,
	"apply_all" boolean DEFAULT false NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "stamp_ids" jsonb DEFAULT '[]'::jsonb NOT NULL;