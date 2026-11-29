CREATE SCHEMA IF NOT EXISTS "ac";
--> statement-breakpoint
CREATE TABLE "ac"."account" (
	"id" text PRIMARY KEY NOT NULL,
	"account_id" text NOT NULL,
	"provider_id" text NOT NULL,
	"user_id" text NOT NULL,
	"access_token" text,
	"refresh_token" text,
	"id_token" text,
	"access_token_expires_at" timestamp with time zone,
	"refresh_token_expires_at" timestamp with time zone,
	"scope" text,
	"password" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ac"."audit_event" (
	"id" text PRIMARY KEY NOT NULL,
	"actor_id" text NOT NULL,
	"target_user_id" text,
	"action" text NOT NULL,
	"details" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ac"."bookmark" (
	"user_id" text NOT NULL,
	"resource_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "bookmark_user_id_resource_id_pk" PRIMARY KEY("user_id","resource_id")
);
--> statement-breakpoint
CREATE TABLE "ac"."completion" (
	"user_id" text NOT NULL,
	"resource_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "completion_user_id_resource_id_pk" PRIMARY KEY("user_id","resource_id")
);
--> statement-breakpoint
CREATE TABLE "ac"."membership" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"plan" text NOT NULL,
	"starts_at" timestamp with time zone NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"revoked_at" timestamp with time zone,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "membership_user_id_unique" UNIQUE("user_id"),
	CONSTRAINT "membership_plan_check" CHECK ("ac"."membership"."plan" in ('monthly','annual')),
	CONSTRAINT "membership_dates_check" CHECK ("ac"."membership"."expires_at" > "ac"."membership"."starts_at")
);
--> statement-breakpoint
CREATE TABLE "ac"."payment" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"plan" text NOT NULL,
	"amount" integer NOT NULL,
	"currency" text NOT NULL,
	"paid_at" timestamp with time zone NOT NULL,
	"reference" text,
	"access_starts_at" timestamp with time zone NOT NULL,
	"access_expires_at" timestamp with time zone NOT NULL,
	"request_id" text NOT NULL,
	"created_by" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "payment_request_id_unique" UNIQUE("request_id"),
	CONSTRAINT "payment_amount_check" CHECK ("ac"."payment"."amount" >= 0),
	CONSTRAINT "payment_plan_check" CHECK ("ac"."payment"."plan" in ('monthly','annual'))
);
--> statement-breakpoint
CREATE TABLE "ac"."rate_limit" (
	"id" text PRIMARY KEY NOT NULL,
	"key" text NOT NULL,
	"count" integer NOT NULL,
	"last_request" bigint NOT NULL,
	CONSTRAINT "rate_limit_key_unique" UNIQUE("key")
);
--> statement-breakpoint
CREATE TABLE "ac"."resource" (
	"id" text PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"url" text NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"source" text DEFAULT '' NOT NULL,
	"format" text DEFAULT 'article' NOT NULL,
	"level" text DEFAULT 'beginner' NOT NULL,
	"external_access" text DEFAULT 'free' NOT NULL,
	"duration_minutes" integer,
	"last_checked_at" timestamp with time zone,
	"tags" text[] DEFAULT '{}'::text[] NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "resource_status_check" CHECK ("ac"."resource"."status" in ('draft','published','archived')),
	CONSTRAINT "resource_format_check" CHECK ("ac"."resource"."format" in ('video','article','documentation','course','website')),
	CONSTRAINT "resource_level_check" CHECK ("ac"."resource"."level" in ('beginner','intermediate','advanced')),
	CONSTRAINT "resource_access_check" CHECK ("ac"."resource"."external_access" in ('free','paid')),
	CONSTRAINT "resource_duration_check" CHECK ("ac"."resource"."duration_minutes" is null or "ac"."resource"."duration_minutes" > 0)
);
--> statement-breakpoint
CREATE TABLE "ac"."roadmap" (
	"id" text PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"slug" text NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "roadmap_slug_unique" UNIQUE("slug"),
	CONSTRAINT "roadmap_status_check" CHECK ("ac"."roadmap"."status" in ('draft','published','archived'))
);
--> statement-breakpoint
CREATE TABLE "ac"."section" (
	"id" text PRIMARY KEY NOT NULL,
	"roadmap_id" text NOT NULL,
	"title" text NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"position" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ac"."section_resource" (
	"section_id" text NOT NULL,
	"resource_id" text NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	"required" boolean DEFAULT true NOT NULL,
	CONSTRAINT "section_resource_section_id_resource_id_pk" PRIMARY KEY("section_id","resource_id")
);
--> statement-breakpoint
CREATE TABLE "ac"."session" (
	"id" text PRIMARY KEY NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"token" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"ip_address" text,
	"user_agent" text,
	"user_id" text NOT NULL,
	"auth_method" text DEFAULT 'password' NOT NULL,
	CONSTRAINT "session_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE "ac"."settings" (
	"id" text PRIMARY KEY DEFAULT 'site' NOT NULL,
	"currency" text DEFAULT 'USD' NOT NULL,
	"monthly_price" integer,
	"annual_price" integer,
	"payment_instructions" text DEFAULT '' NOT NULL,
	"contact_url" text DEFAULT '' NOT NULL,
	"contact_label" text DEFAULT '' NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "settings_price_check" CHECK (("ac"."settings"."monthly_price" is null or "ac"."settings"."monthly_price" >= 0) and ("ac"."settings"."annual_price" is null or "ac"."settings"."annual_price" >= 0))
);
--> statement-breakpoint
CREATE TABLE "ac"."user" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"email_verified" boolean DEFAULT false NOT NULL,
	"image" text,
	"role" text DEFAULT 'user' NOT NULL,
	"must_change_password" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_email_unique" UNIQUE("email"),
	CONSTRAINT "user_role_check" CHECK ("ac"."user"."role" in ('admin','user'))
);
--> statement-breakpoint
CREATE TABLE "ac"."verification" (
	"id" text PRIMARY KEY NOT NULL,
	"identifier" text NOT NULL,
	"value" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "ac"."account" ADD CONSTRAINT "account_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "ac"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ac"."audit_event" ADD CONSTRAINT "audit_event_actor_id_user_id_fk" FOREIGN KEY ("actor_id") REFERENCES "ac"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ac"."audit_event" ADD CONSTRAINT "audit_event_target_user_id_user_id_fk" FOREIGN KEY ("target_user_id") REFERENCES "ac"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ac"."bookmark" ADD CONSTRAINT "bookmark_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "ac"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ac"."bookmark" ADD CONSTRAINT "bookmark_resource_id_resource_id_fk" FOREIGN KEY ("resource_id") REFERENCES "ac"."resource"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ac"."completion" ADD CONSTRAINT "completion_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "ac"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ac"."completion" ADD CONSTRAINT "completion_resource_id_resource_id_fk" FOREIGN KEY ("resource_id") REFERENCES "ac"."resource"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ac"."membership" ADD CONSTRAINT "membership_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "ac"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ac"."payment" ADD CONSTRAINT "payment_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "ac"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ac"."payment" ADD CONSTRAINT "payment_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "ac"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ac"."section" ADD CONSTRAINT "section_roadmap_id_roadmap_id_fk" FOREIGN KEY ("roadmap_id") REFERENCES "ac"."roadmap"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ac"."section_resource" ADD CONSTRAINT "section_resource_section_id_section_id_fk" FOREIGN KEY ("section_id") REFERENCES "ac"."section"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ac"."section_resource" ADD CONSTRAINT "section_resource_resource_id_resource_id_fk" FOREIGN KEY ("resource_id") REFERENCES "ac"."resource"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ac"."session" ADD CONSTRAINT "session_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "ac"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "account_provider_idx" ON "ac"."account" USING btree ("provider_id","account_id");--> statement-breakpoint
CREATE INDEX "account_user_idx" ON "ac"."account" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "resource_search_idx" ON "ac"."resource" USING gin (to_tsvector('english', "title" || ' ' || "description" || ' ' || "source"));--> statement-breakpoint
CREATE INDEX "section_roadmap_idx" ON "ac"."section" USING btree ("roadmap_id");--> statement-breakpoint
CREATE INDEX "section_resource_resource_idx" ON "ac"."section_resource" USING btree ("resource_id");--> statement-breakpoint
CREATE INDEX "session_user_idx" ON "ac"."session" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "user_email_lower_idx" ON "ac"."user" USING btree (lower("email"));--> statement-breakpoint
CREATE INDEX "verification_identifier_idx" ON "ac"."verification" USING btree ("identifier");
