CREATE TABLE "ac"."login_session" (
	"session_id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"method" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	CONSTRAINT "login_session_method_check" CHECK ("ac"."login_session"."method" in ('password','oauth'))
);
--> statement-breakpoint
ALTER TABLE "ac"."login_session" ADD CONSTRAINT "login_session_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "ac"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "login_session_user_idx" ON "ac"."login_session" USING btree ("user_id");