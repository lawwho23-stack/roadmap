ALTER TABLE "ac"."resource" ADD COLUMN "personal_note" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "ac"."roadmap" ADD COLUMN "author_intro" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "ac"."section" ADD COLUMN "experience_note" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "ac"."section" ADD COLUMN "what_i_built" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "ac"."section" ADD COLUMN "estimated_time" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "ac"."section_resource" ADD COLUMN "learned_part" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "ac"."section_resource" ADD COLUMN "why_this_source" text DEFAULT '' NOT NULL;